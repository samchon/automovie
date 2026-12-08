import type {
  IAutoMoviePhysicalSupportPatch,
  IAutoMovieVector3,
} from "@automovie/interface";

/** One limb's planned step and its capture and unloading results. */

export interface IPhysicalBalanceStepCandidate {
  /**
   * The limb's support.
   */
  support: IAutoMoviePhysicalSupportPatch;

  /**
   * Its declared footfall phase.
   */
  phase: number;

  /**
   * The step's length, metres.
   */
  distance: number;

  /**
   * The limb's lead along the capture point's direction.
   */
  lead: number;

  /**
   * The footstep.
   */
  target: IAutoMovieVector3;

  /**
   * The swing's duration, seconds.
   */
  seconds: number;

  /**
   * Whether the capture point lands inside the new support.
   */
  viable: boolean;

  /**
   * How far past the new support it lands, metres.
   */
  violation: number;

  /**
   * Whether the remaining supports already hold the centre of pressure.
   */
  unloadable: boolean;
}
