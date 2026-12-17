import type { IAutoMovieMotionHumanSupport } from "@automovie/interface";

/**
 * Whether a contact is a foot's.
 */
export function isSupportTrajectoryFoot(
  contact: IAutoMovieMotionHumanSupport.IContact,
): boolean {
  return contact.part === "leftFoot" || contact.part === "rightFoot";
}
