import type { IAutoMovieMotionHumanContactWindow } from "@automovie/interface";

/**
 * Contacts carried on the lumbar subtree by the whole-body key fit.
 */
export function supportBalanceUpper(
  contact: IAutoMovieMotionHumanContactWindow,
): boolean {
  return (
    contact.part === "back" ||
    contact.part.endsWith("Arm") ||
    contact.part.endsWith("Hand")
  );
}
