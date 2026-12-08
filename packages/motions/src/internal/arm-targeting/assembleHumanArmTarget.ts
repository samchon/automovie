import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanHand,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * The one goal field assembly; preparation may share the fixed contact
 * decision.
 */
export function assembleHumanArmTarget(
  wrist: IAutoMovieMotionHumanHand.IWrist,
  bend: IAutoMovieVector3,
  contact: IAutoMovieVector3,
  hasContact: boolean,
): IAutoMovieHumanLimbGoal {
  return {
    point: wrist.point,
    rotation: wrist.rotation,
    bend,
    ...(hasContact ? { contact: { ...contact } } : {}),
  };
}
