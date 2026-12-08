import type { AutoMovieEnginePhysicalPushRecovery } from "../../physics/AutoMovieEnginePhysicalPushRecovery";

/** The double-support fall test's outcome. */
export interface IPhysicalDisturbanceResponseTestFall {
  /** The push recovery's state after the test. */
  state: AutoMovieEnginePhysicalPushRecovery.IState;

  /** The foot to swing, when the test calls for a step. */
  swing?: number;
}
