import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieMotionHumanGrasp } from "@automovie/interface";
import type { IHumanGraspFrame } from "./HumanGrasp";

/*
 * A target turned about its wrapped axis through the axis point, as a
 * cylinder's grip may be taken from any side.
 * Parameter target: The target.
 * Parameter turn: Degrees about the wrapped axis.
 * Returns: The turned target.
 */
export function humanGraspReachAround(
  target: IAutoMovieMotionHumanGrasp.ITarget,
  turn: number,
): IAutoMovieMotionHumanGrasp.ITarget;

/*
 * The same wrapped-axis rotation for the hand-only target view.
 */
export function humanGraspReachAround(
  target: IHumanGraspFrame,
  turn: number,
): IHumanGraspFrame;

/*
 * Preserve all supplied target fields while turning only its approach.
 */
export function humanGraspReachAround(
  target: IHumanGraspFrame,
  turn: number,
): IHumanGraspFrame {
  return {
    ...target,
    approach: AutoMovieEngineQuaternion.rotateVector(
      AutoMovieEngineQuaternion.fromAxisAngle(target.axis, turn),
      target.approach,
    ),
  };
}
