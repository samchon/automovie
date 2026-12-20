import type {
  IAutoMovieMark,
  IAutoMovieMotionHumanMotionCaptureOverlays,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IMotionCaptureCase } from "./IMotionCaptureCase";
import type { IMotionCaptureProps } from "./IMotionCaptureProps";

/*
 * Turn a built motion case into the data its draw page receives: every
 * performer and ghost posed at each of the case's instants and at every frame
 * of a 32 fps grid up to the last instant, so stills draw the case's beats and
 * a video draws every frame of its clock; the clock, `N / 32` seconds with `N`
 * the frames up to the last instant; the instants drawn with their labels from
 * `planMotionCaptureInstants`; and the case's prepared overlay marks.
 * Parameter capture: The built case.
 * Parameter raster: Width and height in pixels of every still.
 * Returns: The page's props.
 */
export function planMotionCaptureProps(
  capture: IMotionCaptureCase,
  raster: IPlanMotionCapturePropsRaster,
): IMotionCaptureProps {
  // The case's own instants, then every frame of the grid up to the last of them that is not one already.
  const instants: number[] = capture.times.map(
    (item: IMotionCaptureCase.ITime): number => item.time,
  );
  const listed: Record<number, true> = {};
  for (const t of instants) listed[t] = true;
  let last: number = 0;
  for (const t of instants) last = Math.max(last, t);
  const frames: number = Math.floor(last * FPS) + 1;
  const times: number[] = [
    ...instants,
    ...Array.from(
      { length: frames },
      (_: unknown, k: number): number => k / FPS,
    ).filter((t: number): boolean => listed[t] === undefined),
  ];
  function figure(
    performer: IMotionCaptureCase.IPerformer,
  ): IMotionCaptureProps.IFigure {
    return {
      id: performer.id,
      body: performer.body,
      color: performer.color ?? null,
      poses: times.map((t: number): IMotionCaptureProps.IPose => performer.pose(t)),
    };
  }
  return {
    name: capture.name,
    fps: FPS,
    end: frames / FPS,
    times,
    instants: planMotionCaptureInstants(capture.times),
    raster,
    performers: capture.performers.map(figure),
    ...(capture.spheres === undefined ? {} : {
      spheres: capture.spheres.map(
        (
          { id, radius, color, centre }: IMotionCaptureCase.ISphere,
        ): IMotionCaptureProps.ISphere => ({
          id,
          radius,
          color,
          centres: times.map((t: number): IAutoMovieVector3 => centre(t)),
        }),
      ),
    }),
    ...(capture.solids === undefined ? {} : {
      solids: capture.solids.map(
        (
          { id, color, shapes, frame }: IMotionCaptureCase.ISolid,
        ): IMotionCaptureProps.ISolid => ({
          id,
          color,
          shapes: [...shapes],
          frames: times.map((t: number): IAutoMovieRigidTransform => frame(t)),
        }),
      ),
    }),
    ghosts: (capture.ghosts ?? []).map(
      (
        ghost: IMotionCaptureCase.IGhost,
      ): IMotionCaptureProps["ghosts"][number] => ({
        ...figure(ghost),
        opacity: ghost.opacity,
      }),
    ),
    marks: markMotionCaptureCase({
      trails: capture.trails ?? [],
      targets: capture.targets ?? [],
      drift: capture.drift ?? [],
    }),
    boxes: capture.boxes ?? [],
  };
}
/*
 * Frames per second of a case's grid: 32, a power of two, so every frame second
 * `k / 32` and the clock `N / 32` are exact binary fractions, which a video's
 * whole-frame check needs and a seek's match of seconds relies on.
 */
const FPS: number = 32;

/*
 * The record of `IPlanMotionCapturePropsRaster`'s site.
 */
type IPlanMotionCapturePropsRaster = { width: number; height: number };

/** Combine labels at the capture file's millisecond precision only. */
function planMotionCaptureInstants(
  times: readonly IMotionCaptureCase.ITime[],
): IMotionCaptureProps["instants"] {
  const rows = new Map<string, { time: number; labels: Set<string> }>();
  for (const { time, label } of times) {
    const key = time.toFixed(3);
    const known = rows.get(key);
    if (known === undefined) rows.set(key, { time, labels: new Set([label]) });
    else known.labels.add(label);
  }
  return Array.from(rows.values(), ({ time, labels }) => ({
    time, label: [...labels].join(" / "),
  }));
}

const DRIFT = 0x7b4fa8;

/** Format the case's already measured points for the draw page and legend. */
function markMotionCaptureCase(
  props: IAutoMovieMotionHumanMotionCaptureOverlays,
): IAutoMovieMark[] {
  // A kind per colour, labelled by the overlays drawn in it.
  const colors: Record<number, "trail" | "target" | "trail and target"> = {};
  for (const trail of props.trails)
    if (trail.points.length !== 0) colors[trail.color] = "trail";
  for (const target of props.targets)
    colors[target.color] =
      colors[target.color] === undefined || colors[target.color] === "target"
        ? "target"
        : "trail and target";
  const kinds: Record<number, Pick<IAutoMovieMark, "kind" | "label">> = {};
  for (const [color, used] of Object.entries(colors)) {
    const hex: string = Number(color).toString(16).padStart(6, "0");
    kinds[Number(color)] = {
      kind: `case/${hex}`,
      label: `${used} ${hex}`,
    };
  }
  function flat(points: readonly IAutoMovieVector3[]): number[] {
    return points.flatMap((p: IAutoMovieVector3): number[] => [p.x, p.y, p.z]);
  }

  const marks: IAutoMovieMark[] = [];
  for (const [index, trail] of props.trails.entries()) {
    if (trail.points.length === 0) continue;
    marks.push({
      path: `case/trail/${index}`,
      ...kinds[trail.color]!,
      color: trail.color,
      shape:
        trail.points.length === 1
          ? { type: "points", points: flat(trail.points) }
          : { type: "polyline", points: flat(trail.points), closed: false },
      flagged: false,
      anchor: null,
    });
  }
  for (const [index, target] of props.targets.entries())
    marks.push({
      path: `case/target/${index}`,
      ...kinds[target.color]!,
      color: target.color,
      shape: { type: "points", points: flat([target.at]) },
      flagged: false,
      anchor: null,
    });
  for (const [index, set] of props.drift.entries()) {
    const within: IAutoMovieVector3[] = [];
    const beyond: IAutoMovieVector3[] = [];
    for (const sample of set.samples)
      (sample.drift > set.limit ? beyond : within).push(sample.at);
    for (const [flagged, samples] of [
      [false, within],
      [true, beyond],
    ] as const) {
      if (samples.length === 0) continue;
      marks.push({
        path: `case/drift/${index}/${flagged ? "beyond" : "within"}`,
        kind: "case/drift",
        label: "drift",
        color: DRIFT,
        shape: { type: "points", points: flat(samples) },
        flagged,
        anchor: null,
      });
    }
  }
  return marks;
}
