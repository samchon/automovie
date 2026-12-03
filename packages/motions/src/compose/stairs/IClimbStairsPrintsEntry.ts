import type { IClimbStairsPrintsPrint } from "./IClimbStairsPrintsPrint";
import type { IClimbStairsPrintsMove } from "./IClimbStairsPrintsMove";

/*
 * A footprint and the step that set it, none for the entry.
 */
export interface IClimbStairsPrintsEntry {
  /*
   * The footprint.
   */
  print: IClimbStairsPrintsPrint;

  /*
   * The step.
   */
  move?: IClimbStairsPrintsMove;
}
