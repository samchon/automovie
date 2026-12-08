import type { IEquinePitchPlan } from "../equine-body-placement/IEquinePitchPlan";
import type { IEquineFootworkInstant } from "../equine-footing/IEquineFootworkInstant";

/**
 * One assembly's flight events.
 */
export interface IEquineFlightClockClock {
  /**
   * Film second both hinds are down for the push-off.
   */
  push: number;
  /**
   * Film second of final hind liftoff.
   */
  takeoff: number;
  /**
   * Film second of first fore landing.
   */
  landing: number;
  /**
   * Film second the first fore stance ends.
   */
  absorb: number;
  /**
   * The published jump cues.
   */
  instants: readonly IEquineFootworkInstant[];
  /**
   * The trunk's planned height and pitch through the jump; absent without a
   * jump.
   */
  pitch?: IEquinePitchPlan;
}
