import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanTrace,
  IAutoMovieMotionHumanVariation,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanTrace } from "../../authoring/AutoMovieMotionHumanTrace";
import { AutoMovieMotionHumanVariation } from "../../authoring/AutoMovieMotionHumanVariation";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanSkill } from "../../skill/internal/HumanSkill";
import { HUMAN_VARIATION_DRAW_TRUNCATE } from "./AutoMovieMotionHumanVariationDraw";
import type { IHumanTracePathTimed } from "./IHumanTracePathTimed";
import { humanTracePathLayout } from "./humanTracePathLayout";
import { humanTracePathTime } from "./humanTracePathTime";
import type { IHumanTraceSize } from "./IHumanTraceSize";
import type { IHumanTraceTimed } from "./IHumanTraceTimed";
import { humanTraceLimits } from "./humanTraceLimits";
import { humanTraceDefaulted } from "./humanTraceDefaulted";
import { humanTraceScaled } from "./humanTraceScaled";

/*
 * A path laid out (`humanTracePathLayout`), timed under the hand's rate
 * limits and stretched uniformly over the window from `from` to `to`, its
 * pass's size drawn. Refuses as the layout does, and with `parameter` (axis
 * `axis`) when the
 * window does not move forward or is shorter than the path's time-optimal
 * timing, with `feasible` the shortest window.
 */
export function humanTraceTimed(
  context: IAutoMovieMotionHumanActionContext,
  props: {
    path: IAutoMovieMotionHumanTrace.IPath;
    frame: IAutoMovieMotionFrameTarget;
    from: number;
    to: number;
    axis: string;
    label: string;
    uses: IAutoMovieMotionHumanDefault.IUse[];
  },
): IHumanTraceTimed {
  const { from, to } = props;
  if (!(to > from))
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: props.axis,
      value: props.label,
      reason: `the path's window ends at ${to.toFixed(3)} s, not after its start at ${from.toFixed(3)} s`,
      fix: "name a closing instant after the opening one",
    });
  const points: IAutoMovieVector3[] = humanTracePathLayout(
    context,
    props.path,
    props.frame,
  );
  const pivot: IAutoMovieVector3 =
    props.path.type === "polyline" ? points[0]! : { x: 0, y: 0, z: 0 };
  const timing: IHumanTracePathTimed = humanTracePathTime(
    points,
    humanTraceLimits(context, props.uses),
    humanTraceDefaulted(context, "contact.touch", props.uses),
  );
  if (timing.duration > to - from)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: props.axis,
      value: to - from,
      feasible: {
        kind: "range",
        minimum: timing.duration,
        maximum: null,
        unit: "s",
      },
      reason: `the path needs at least ${timing.duration.toFixed(3)} s at the hand's rate limits, and its window is ${(to - from).toFixed(3)} s`,
      fix: "lengthen the phase the path runs over, or shorten the path",
    });
  // The time-optimal timing stretched uniformly over the window.
  const stretch: number = timing.duration / (to - from);
  const size: IHumanTraceSize = sized(context, props.path, (to - from) / timing.duration);
  return {
    points,
    pivot,
    timed: timing,
    size,
    local: (seconds: number): IAutoMovieVector3 =>
      humanTraceScaled(
        timing.at((Math.min(to, Math.max(from, seconds)) - from) * stretch),
        pivot,
        size.scale,
      ),
  };
}

/*
 * The pass's size: a draw of `AMPLITUDE`, its spread shrunk until the largest
 * scale the truncated draw can give fits the window. A path scaled by `s`
 * keeps the window's stretched timing within the rate limits while
 * `s <= room`, since each coordinate's rate scales by `s` and its acceleration
 * by `s` over the square of the stretch.
 */
function sized(
  context: IAutoMovieMotionHumanActionContext,
  path: IAutoMovieMotionHumanTrace.IPath,
  room: number,
): IHumanTraceSize {
  if (path.type === "circle" && typeof path.radius !== "number")
    return { scale: 1, extremes: [1] };
  // Read when a pass is sized, never at module load: the owner's module imports
  // this one, so its constant exists only once both have loaded.
  const range: IAutoMovieMotionHumanVariation.IRange =
    AutoMovieMotionHumanTrace.AMPLITUDE;
  const [novice, elite] = range.scatter ?? [0, 0];
  const share: number = range.style ?? AutoMovieMotionHumanVariation.STYLE;
  const envelope: number =
    HumanSkill.quantity(context.skill, range.axis ?? "path", novice, elite) *
    HUMAN_VARIATION_DRAW_TRUNCATE *
    (Math.sqrt(share) + Math.sqrt(1 - share));
  const fit: number =
    envelope === 0 ? 0 : Math.min(1, (room - 1) / envelope);
  const drawn: IAutoMovieMotionHumanVariation.IQuantified =
    AutoMovieMotionHumanVariation.quantity(context, { range });
  const scale: number = 1 + fit * (drawn.value - 1);
  return {
    scale,
    extremes: [1 - fit * envelope, 1 + fit * envelope],
    use: { ...drawn.use, value: scale },
  };
}
