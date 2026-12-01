import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanTrace,
  IAutoMovieMotionHumanVariation,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanDefaults } from "../../authoring/AutoMovieMotionHumanDefaults";
import { AutoMovieMotionHumanTrace } from "../../authoring/AutoMovieMotionHumanTrace";
import { AutoMovieMotionHumanVariation } from "../../authoring/AutoMovieMotionHumanVariation";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import type { HumanKnotTiming } from "../../posture/internal/HumanKnotTiming";
import { HumanSkill } from "../../skill/internal/HumanSkill";
import { HUMAN_VARIATION_DRAW_TRUNCATE } from "./AutoMovieMotionHumanVariationDraw";
import type { IHumanTracePathTimed } from "./IHumanTracePathTimed";
import type { IHumanTracePathSpan } from "./IHumanTracePathSpan";
import { humanTracePathLayout, humanTracePathTime } from "./HumanTracePath";
import type { IHumanTraceSize } from "./IHumanTraceSize";
import type { IHumanTraceTimed } from "./IHumanTraceTimed";

/*
 * A traced path's layout, timing, pass size and contact windows, shared by
 * `AutoMovieMotionHumanTrace.along` and `AutoMovieMotionHumanReach`'s `trace`
 * stage, so a path traced either way lies, times and varies the same.
 */

/*
 * The hand's rate limits the path is timed under, for this occurrence,
 * their uses recorded.
 */
export function humanTraceLimits(
  context: IAutoMovieMotionHumanActionContext,
  uses: IAutoMovieMotionHumanDefault.IUse[],
): HumanKnotTiming.ILimit {
  return {
    velocity: humanTraceDefaulted(context, "trace.velocity", uses),
    acceleration: humanTraceDefaulted(context, "trace.acceleration", uses),
  };
}

/*
 * A numeric default's value for this occurrence, its use recorded.
 */
export function humanTraceDefaulted(
  context: IAutoMovieMotionHumanActionContext,
  key: IAutoMovieMotionHumanDefault.Key,
  uses: IAutoMovieMotionHumanDefault.IUse[],
): number {
  const valued: IAutoMovieMotionHumanDefault.IValued =
    AutoMovieMotionHumanDefaults.value(context, { key });
  uses.push(valued.use);
  return typeof valued.value === "number" ? valued.value : 0;
}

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
      scaled(
        timing.at((Math.min(to, Math.max(from, seconds)) - from) * stretch),
        pivot,
        size.scale,
      ),
  };
}

/*
 * The path's points at each extreme size a pass can be drawn at, `count`
 * per size, so point `k` is the path's point `k % count`.
 */
export function humanTraceExtremes(traced: IHumanTraceTimed): IAutoMovieVector3[] {
  return traced.size.extremes.flatMap((s: number): IAutoMovieVector3[] =>
    traced.points.map((p: IAutoMovieVector3): IAutoMovieVector3 =>
      scaled(p, traced.pivot, s),
    ),
  );
}

/*
 * The window's spans the path lies on the surface, in action seconds.
 */
export function humanTraceSurfaces(
  traced: IHumanTraceTimed,
  from: number,
  to: number,
): (readonly [number, number])[] {
  const duration: number = traced.timed.duration;
  return traced.timed.surfaces.map(
    (span: IHumanTracePathSpan): readonly [number, number] => [
      span.from === 0 ? from : from + (to - from) * (span.from / duration),
      span.to === duration ? to : from + (to - from) * (span.to / duration),
    ],
  );
}

/*
 * A point of a frame, world metres.
 */
export function humanTracePlace(
  frame: IAutoMovieRigidTransform,
  local: IAutoMovieVector3,
): IAutoMovieVector3 {
  return AutoMovieEngineVector3.add(
    frame.position,
    AutoMovieEngineQuaternion.rotateVector(frame.rotation, local),
  );
}

/*
 * The tracing part's contact windows on a site frame's entity, one over
 * each stretch the path lies on the surface (action seconds), no load: a
 * path lies on a surface without bearing the body. A stretch of no length
 * opens none.
 */
export function humanTraceContacts(
  frame: IAutoMovieMotionFrameTarget,
  part: `${AutoMovieHumanSide}Hand` | `${AutoMovieHumanSide}Foot`,
  spans: readonly (readonly [number, number])[],
  duration: number,
): IAutoMovieMotionHumanContactWindow[] {
  if (frame.type !== "site" || frame.entity === undefined) return [];
  const subject: string = frame.entity;
  return spans
    .filter(([from, to]: readonly [number, number]): boolean => to > from)
    .map(
      ([from, to]: readonly [number, number]): IAutoMovieMotionHumanContactWindow => ({
        kind: "bear",
        part,
        load: 0,
        support: { kind: "prop", subject },
        from: from / duration,
        to: to / duration,
      }),
    );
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

/*
 * A path point scaled in the frame's XZ plane about a pivot, its height kept.
 */
function scaled(
  point: IAutoMovieVector3,
  pivot: IAutoMovieVector3,
  scale: number,
): IAutoMovieVector3 {
  return {
    x: pivot.x + scale * (point.x - pivot.x),
    y: point.y,
    z: pivot.z + scale * (point.z - pivot.z),
  };
}
