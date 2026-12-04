import type * as QuadrupedStridePlan from "../../quadruped-gait/QuadrupedStridePlan";

/**
 * One candidate takeoff stride's moved landings and event phases.
 */
export interface ICandidate {
  /*
   * The moved landings.
   */
  moved: readonly QuadrupedStridePlan.IMoved[];
  /*
   * Phase of final hind liftoff.
   */
  takeoff: number;
  /*
   * Phase of the first fore landing.
   */
  landing: number;
  /*
   * Phase the hold stands at.
   */
  hold: number;
  /*
   * Phase of the approach cue.
   */
  approach: number;
  /*
   * Phase of the recovery cue.
   */
  recovery: number;
  /*
   * Phase the push-off begins.
   */
  push: number;
  /*
   * Phase the landing is absorbed.
   */
  absorb: number;
}
