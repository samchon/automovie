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

function markMotionCaptureCase(
  overlays: IAutoMovieMotionHumanMotionCaptureOverlays,
): IAutoMovieMark[] {
  const marks: IAutoMovieMark[] = [];
  // A colour has a single legend entry even when a target and its trail share it.
  const labels = new Map<number, Set<string>>();
  function add(
    role: string,
    index: string,
    color: number,
    shape: IAutoMovieMark.IShape,
    flagged: boolean,
  ): void {
    const names = labels.get(color) ?? new Set<string>();
    names.add(role);
    labels.set(color, names);
    marks.push({
      path: `case/${role}/${index}`,
      kind: `case/${color.toString(16).padStart(6, "0")}`,
      label: role, color, shape, flagged, anchor: null,
    });
  }
  for (const [index, trail] of overlays.trails.entries()) {
    if (!trail.points.length) continue;
    const points = trail.points.flatMap(({ x, y, z }) => [x, y, z]);
    add("trail", String(index), trail.color, trail.points.length === 1
      ? { type: "points", points }
      : { type: "polyline", points, closed: false }, false);
  }
  for (const [index, target] of overlays.targets.entries()) {
    const { at: { x, y, z }, radius: r, color } = target;
    // The three diameters show the authored tolerance in each orthographic view.
    add("target", String(index), color, r === 0
      ? { type: "points", points: [x, y, z] }
      : { type: "segments", points: [
          x - r, y, z, x + r, y, z,
          x, y - r, z, x, y + r, z,
          x, y, z - r, x, y, z + r,
        ] }, false);
  }
  // Use the drift swatch from the capture renderer's stampDrawLegend test.
  for (const [group, { samples, limit }] of overlays.drift.entries())
    for (const [index, { at: { x, y, z }, drift }] of samples.entries())
      add("drift", `${group}/${index}`, 0x7b4fa8,
        { type: "points", points: [x, y, z] }, drift > limit);
  for (const mark of marks) mark.label = [...labels.get(mark.color)!].join(" / ");
  return marks;
}
