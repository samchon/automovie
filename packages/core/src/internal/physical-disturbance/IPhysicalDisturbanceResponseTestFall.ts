import type { AutoMovieCorePhysicalPushRecovery } from "../../physics/dynamics/AutoMovieCorePhysicalPushRecovery";

/** The double-support fall test's outcome. */
export interface IPhysicalDisturbanceResponseTestFall {
  /** The push recovery's state after the test. */
  state: AutoMovieCorePhysicalPushRecovery.IState;

  /** The foot to swing, when the test calls for a step. */
  swing?: number;
}
