import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieMotionHumanFoot, IAutoMovieVector3 } from "@automovie/interface";
import { raiseHumanLegAnkle } from "./raiseHumanLegAnkle";

/*
 * Leg primitives: a foot kept on the floor, and a foot lifted and set down
 * somewhere else.
 *
 * A foot is a placement of its ankle and its rotation (HumanFoot), and
 * the leg is an effector goal solved by inverse kinematics. A planted foot
 * declares its toes' joint as the goal's contact, so where the ankle cannot
 * hold the foot flat the heel rises about the ball and the foot does not slide
 * (`humanFootHeelOff`). The knee bends over the foot: its hint is ahead of the
 * knee's rest place along the foot's own heading (Perry and Burnfield, Gait
 * Analysis, 2nd ed.).
 */

/*
 * A foot on its way from one placement to another: the ankle on the straight
 * line between them raised by `4 c s (1 - s)`, a parabola that leaves and
 * lands at the floor and peaks at the clearance `c` half way, and the
 * rotation turned by spherical interpolation.
 * Parameter from: The placement at progress 0.
 * Parameter to: The placement at progress 1.
 * Parameter clearance: The ankle's greatest rise, metres.
 * Parameter progress: How far along, in [0, 1].
 * Returns: The placement.
 */
export function humanLegArc(
  from: IAutoMovieMotionHumanFoot.IPlacement,
  to: IAutoMovieMotionHumanFoot.IPlacement,
  clearance: number,
  progress: number,
): IAutoMovieMotionHumanFoot.IPlacement {
  const s: number = Math.min(1, Math.max(0, progress));
  return {
    ankle: swingAnkle(from.ankle, to.ankle, clearance, s),
    rotation: AutoMovieEngineQuaternion.slerp(from.rotation, to.rotation, s),
  };
}

/*
 * The original ankle interpolation and parabolic lift, with unchanged grouping.
 */
function swingAnkle(
  from: IAutoMovieVector3,
  to: IAutoMovieVector3,
  clearance: number,
  share: number,
): IAutoMovieVector3 {
  return raiseHumanLegAnkle(AutoMovieEngineVector3.lerp(from, to, share), clearance, share);
}
