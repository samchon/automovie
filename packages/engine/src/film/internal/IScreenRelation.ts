import type { Sign } from "./Sign";

/*
 * Signed screen offset of a target from a subject, per axis.
 */
export interface IScreenRelation {
  /*
   * Positive when the target is screen-right of the subject.
   */
  horizontal: Sign;

  /*
   * Positive when the target is above the subject on screen.
   */
  vertical: Sign;
}
