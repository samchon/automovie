import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanSegment,
} from "@automovie/interface";

/**
 * A carried hand's planted goal on its frame bone.
 */
export function humanCarriedGoal(
  carry: IAutoMovieMotionHumanSegment.ICarry,
): IAutoMovieHumanLimbGoal {
  return {
    point: carry.position,
    rotation: carry.rotation,
    bend: carry.elbow,
    on: carry.frame,
    reference: carry.reference,
    planted: true,
  };
}
