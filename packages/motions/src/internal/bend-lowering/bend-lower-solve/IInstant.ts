import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

import { prepare as humanPhysicsPrepare } from "../../law/human-physics/prepare";

/**
 * An actual instant and its action event clock for a static lower-key query.
 */
export interface IInstant {
  /**
   * Absolute film second at the start of the observed action.
   */
  start: number;
  /**
   * Local action second at which the lowering is read.
   */
  seconds: number;
  /**
   * The actual action duration and its named event shares.
   */
  timing: Parameters<typeof humanPhysicsPrepare>[3];
  /**
   * Resolver of any bound declared on another action or cue.
   */
  instant?: IAutoMovieMotionHumanActionContext.Instant;
}
