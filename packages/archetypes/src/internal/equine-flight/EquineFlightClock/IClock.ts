import type { IInstant } from "../../equine-footing/EquineFootwork";
import { type IPlan as IEquinePitchPlan } from "../../equine-body-placement/EquinePitch";

/**
 * One assembly's flight events.
 */
export interface IClock {
  /*
   * Film second both hinds are down for the push-off.
   */
  push: number;
  /*
   * Film second of final hind liftoff.
   */
  takeoff: number;
  /*
   * Film second of first fore landing.
   */
  landing: number;
  /*
   * Film second the first fore stance ends.
   */
  absorb: number;
  /*
   * The published jump cues.
   */
  instants: readonly IInstant[];
  /*
   * The trunk's planned height and pitch through the jump; absent without a
   * jump.
   */
  pitch?: IEquinePitchPlan;
}
