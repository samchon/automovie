import type { IAutoMovieVector3 } from "@automovie/interface";

import type { ILock as IHumanContactWindowLock } from "./ILock";

/**
 * What a sample of the controller gives.
 */
export interface ILockStep {
  /**
   * The offset of the shown contact from the animated toe.
   */
  offset: IAutoMovieVector3;

  /**
   * The lock after it.
   */
  lock: IHumanContactWindowLock;
}
