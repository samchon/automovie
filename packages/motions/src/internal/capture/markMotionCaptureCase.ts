import type {
  IAutoMovieMark,
  IAutoMovieMotionHumanMotionCaptureOverlays,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Turn a motion case's overlays into inspection marks: trails as polylines,
 * targets as points, and drift samples as points flagged where their drift
 * exceeds their limit.
 *
 * A case colours each overlay itself, and an inspection draws every mark of one
 * kind in one colour and refuses two kinds in one colour, so a trail or target
 * kind is its colour: `case/<rrggbb>`, labelled by the overlays drawn in it and
 * the colour, such as `trail and target d04040`, short enough for a legend
 * stamped on a still beside the colour's swatch. Drift samples are the kind
 * `case/drift`, labelled `drift`, in violet `7b4fa8`; the samples within their
 * limit form one mark and those beyond it a flagged one, which the inspection
 * draws in its flag colour. Paths are `case/trail/<i>`, `case/target/<i>` and
 * `case/drift/<i>/within` or `/beyond`, so the pattern `case` selects them all.
 * Every mark is in world metres and unanchored. A trail of one point is drawn
 * as a point, and an empty trail or drift set gives no mark.
 * Parameter props: The case's overlays.
 * Returns: The trail marks, then the targets, then the drift.
 */
export function markMotionCaptureCase(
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
/**
 * Colour of the drift kind: a violet no case overlay uses and the inspection
 * reserves for nothing.
 */
const DRIFT: number = 0x7b4fa8;
