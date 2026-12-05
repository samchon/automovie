import type { IEquineJumpFlight } from "./IEquineJumpFlight";

/**
 * One candidate's best takeoff spot: its flight and that flight's seconds.
 */
export interface IEquineJumpSpot {
  /**
   * The planned flight.
   */
  flight: IEquineJumpFlight;
  /**
   * Its seconds from final hind liftoff to first fore landing.
   */
  seconds: number;
}
