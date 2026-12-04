import type { IHold } from "../../quadruped-placement/QuadrupedRideClock";
import type * as QuadrupedStridePlan from "../../quadruped-gait/QuadrupedStridePlan";

/**
 * The planned flight.
 */
export interface IFlight {
  /*
   * The takeoff stride's moved landings.
   */
  moved: readonly QuadrupedStridePlan.IMoved[];
  /*
   * The hoof-clock hold inside the flight.
   */
  hold: IHold;
  /*
   * The approach's stride adjustment that brings the takeoff to its spot,
   * spread over the leg before the push-off; absent when the strides keep
   * their clock.
   */
  stretch?: IHold;
  /*
   * The phase the hold stands at.
   */
  phase: number;
  /*
   * Phase of final hind liftoff.
   */
  takeoff: number;
  /*
   * Phase of the first fore landing.
   */
  landing: number;
  /*
   * Phase of the approach cue, one stride before takeoff.
   */
  approach: number;
  /*
   * Phase of the recovery cue, the leading fore's second landing after the
   * flight.
   */
  recovery: number;
  /*
   * Phase the push-off begins: the trailing hind's takeoff landing, both
   * hinds then down.
   */
  push: number;
  /*
   * Phase the landing is absorbed: the end of the first fore's stance.
   */
  absorb: number;
}
