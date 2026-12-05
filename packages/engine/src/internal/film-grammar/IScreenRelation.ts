import type { ScreenSign } from "./ScreenSign";

/**
 * Signed screen offset of a target from a subject, per axis.
 */
export interface IScreenRelation {
  /**
   * Positive when the target is screen-right of the subject.
   */
  horizontal: ScreenSign;

  /**
   * Positive when the target is above the subject on screen.
   */
  vertical: ScreenSign;
}
