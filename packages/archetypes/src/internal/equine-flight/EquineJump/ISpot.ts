import type { IFlight } from "./IFlight";

/**
 * One candidate's best takeoff spot: its flight and that flight's seconds.
 */
export interface ISpot {
  /*
   * The planned flight.
   */
  flight: IFlight;
  /*
   * Its seconds from final hind liftoff to first fore landing.
   */
  seconds: number;
}
