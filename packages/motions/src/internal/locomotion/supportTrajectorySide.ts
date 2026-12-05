import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanSupport,
} from "@automovie/interface";

/**
 * The side of a foot contact.
 */
export function supportTrajectorySide(
  contact: IAutoMovieMotionHumanSupport.IContact,
): AutoMovieHumanSide {
  return contact.part.startsWith("left") ? "left" : "right";
}
