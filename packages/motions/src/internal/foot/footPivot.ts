import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanFoot, IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionHumanLimits } from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { AutoMovieMotionHumanLimits } from "../../authoring/AutoMovieMotionHumanLimits";

import { forward } from "./forward";
import { turned } from "./turned";

/**
 * Turns a planted foot about its ball or heel and holds the turn to the
 * act's end. The chosen socket stays on the floor.
 */
export function footPivot<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanFoot.IPivot<Instant>,
): IAutoMovieMotionHumanPreparedPart {
  const joints: IAutoMovieMotionHumanLimits["joints"] =
    AutoMovieMotionHumanLimits.of(context).joints;
  const hip: IAutoMovieMotionHumanLimits.IRange | undefined = (
    props.side === "left" ? joints.leftUpperLeg : joints.rightUpperLeg
  )?.twist;
  // Positive twist is external rotation, the toes turned outward.
  const minimum: number = hip?.minimum ?? -Infinity;
  const maximum: number = hip?.maximum ?? Infinity;
  if (!(props.yaw >= minimum && props.yaw <= maximum))
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "yaw",
      value: props.yaw,
      feasible: {
        kind: "range",
        minimum: Number.isFinite(minimum) ? minimum : null,
        maximum: Number.isFinite(maximum) ? maximum : null,
        unit: "degrees",
      },
      reason: `a ${props.yaw} degree pivot is beyond the hip's rotation range`,
      fix: "turn the pelvis with the foot (Trunk.turn) or ask for less",
    });
  const start: number = props.phases.time(props.start);
  const end: number = props.phases.time(props.end);
  forward(props.end, start, end);
  // +X is the body's left, so a left foot turns outward with +yaw about +Y
  // and a right foot with -yaw.
  const outward: number = props.side === "left" ? 1 : -1;
  const ratio: (t: number) => number = props.phases.ratio(
    props.start,
    props.end,
  );
  return turned(context, props, {
    command: "AutoMovieMotionHumanFoot.pivot",
    axis: "heading",
    stops: [start, end, props.phases.end],
    turn: (t: number): number => outward * props.yaw * ratio(t),
  });
}
