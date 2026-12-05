
import type { IOverheadSweep } from "./IOverheadSweep";

/** The `sweeps` of `IOverheadHandGap`. */
export interface IOverheadHandGapSweeps {
  /**
   * Passage around the head, when both hands hold the loop.
   */
  assisted: IOverheadSweep;

  /**
   * Final placement by the carrier alone.
   */
  carried: IOverheadSweep;

  /** The lift while the second grip is still free. */
  approaching: IOverheadSweep;

  /** The final wear contact with both grips still held. */
  seating: IOverheadSweep;
}
