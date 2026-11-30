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
import { AutoMovieMotionHumanVariation } from "../../authoring/AutoMovieMotionHumanVariation";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import type { HumanKnotTiming } from "../../posture/internal/HumanKnotTiming";
import { HumanSkill } from "../../skill/internal/HumanSkill";
import { AutoMovieMotionHumanVariationDraw } from "./AutoMovieMotionHumanVariationDraw";
import { HumanTracePath } from "./HumanTracePath";

/*
 * A traced path's layout, timing, pass size and contact windows, shared by
 * `AutoMovieMotionHumanTrace.along` and `AutoMovieMotionHumanReach`'s `trace`
 * stage, so a path traced either way lies, times and varies the same.
 */
export namespace motionHumanTrace {
  /*
   * How much a traced path's size differs from pass to pass and from person
   * to person (`AutoMovieMotionHumanTrace.AMPLITUDE`).
   */
  export const AMPLITUDE: IAutoMovieMotionHumanVariation.IRange = {
    key: "trace.amplitude",
    novice: 1,
    elite: 1,
    unit: "",
    source: {
      type: "provisional",
      missing:
        "the pass-to-pass coefficient of variation of a traced path's size for novice and skilled adults (about 5 % for skilled adult handwriting, attributed to van Galen 1991; the novice's 10 % is unmeasured)",
    },
    axis: "path",
    scatter: [0.1, 0.05],
  };

  /*
   * One pass's size: the scale the path is drawn at, the smallest and the
   * largest scale its draw can give, where the reach is judged, and its report
   * entry; scale 1 and no entry for a circle sized by a site.
   */
  export interface ISize {
    scale: number;
    extremes: readonly number[];
    use?: IAutoMovieMotionHumanVariation.IUse;
  }

  /*
   * A path laid out and timed over a window: its points in the frame, the
   * pivot a pass's size scales about, the time-optimal timing, the pass's
   * size, and the point in the frame at a second of the window.
   */
  export interface ITimed {
    points: readonly IAutoMovieVector3[];
    pivot: IAutoMovieVector3;
    timed: HumanTracePath.ITimed;
    size: ISize;
    local: (seconds: number) => IAutoMovieVector3;
  }

  /*
   * The hand's rate limits the path is timed under, for this occurrence,
   * their uses recorded.
   */
  export function limits(
    context: IAutoMovieMotionHumanActionContext,
    uses: IAutoMovieMotionHumanDefault.IUse[],
  ): HumanKnotTiming.ILimit {
    return {
      velocity: defaulted(context, "trace.velocity", uses),
      acceleration: defaulted(context, "trace.acceleration", uses),
    };
  }

  /*
   * A numeric default's value for this occurrence, its use recorded.
   */
  export function defaulted(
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
   * A path laid out (`HumanTracePath.layout`), timed under the hand's rate
   * limits and stretched uniformly over the window from `from` to `to`, its
   * pass's size drawn. Refuses as the layout does, and with `parameter` (axis
   * `axis`) when the
   * window does not move forward or is shorter than the path's time-optimal
   * timing, with `feasible` the shortest window.
   */
  export function timed(
    context: IAutoMovieMotionHumanActionContext,
    props: {
      path: IAutoMovieMotionHumanTrace.Path;
      frame: IAutoMovieMotionFrameTarget;
      from: number;
      to: number;
      axis: string;
      label: string;
      uses: IAutoMovieMotionHumanDefault.IUse[];
    },
  ): ITimed {
    const { from, to } = props;
    if (!(to > from))
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: props.axis,
        value: props.label,
        reason: `the path's window ends at ${to.toFixed(3)} s, not after its start at ${from.toFixed(3)} s`,
        fix: "name a closing instant after the opening one",
      });
    const points: IAutoMovieVector3[] = HumanTracePath.layout(
      context,
      props.path,
      props.frame,
    );
    const pivot: IAutoMovieVector3 =
      props.path.type === "polyline" ? points[0]! : { x: 0, y: 0, z: 0 };
    const timing: HumanTracePath.ITimed = HumanTracePath.time(
      points,
      limits(context, props.uses),
      defaulted(context, "contact.touch", props.uses),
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
    const size: ISize = sized(context, props.path, (to - from) / timing.duration);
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
  export function extremes(traced: ITimed): IAutoMovieVector3[] {
    return traced.size.extremes.flatMap((s: number): IAutoMovieVector3[] =>
      traced.points.map((p: IAutoMovieVector3): IAutoMovieVector3 =>
        scaled(p, traced.pivot, s),
      ),
    );
  }

  /*
   * The window's spans the path lies on the surface, in action seconds.
   */
  export function surfaces(
    traced: ITimed,
    from: number,
    to: number,
  ): (readonly [number, number])[] {
    const duration: number = traced.timed.duration;
    return traced.timed.surfaces.map(
      (span: HumanTracePath.ISpan): readonly [number, number] => [
        span.from === 0 ? from : from + (to - from) * (span.from / duration),
        span.to === duration ? to : from + (to - from) * (span.to / duration),
      ],
    );
  }

  /*
   * A point of a frame, world metres.
   */
  export function place(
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
  export function contacts(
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
  path: IAutoMovieMotionHumanTrace.Path,
  room: number,
): motionHumanTrace.ISize {
  if (path.type === "circle" && typeof path.radius !== "number")
    return { scale: 1, extremes: [1] };
  const range: IAutoMovieMotionHumanVariation.IRange = motionHumanTrace.AMPLITUDE;
  const [novice, elite] = range.scatter ?? [0, 0];
  const share: number = range.style ?? AutoMovieMotionHumanVariation.STYLE;
  const envelope: number =
    HumanSkill.quantity(context.skill, range.axis ?? "path", novice, elite) *
    AutoMovieMotionHumanVariationDraw.TRUNCATE *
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
