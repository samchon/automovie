import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

import { HumanPhysics } from "../../law/internal/HumanPhysics";

/*
 * The action clock a lowering key is read on.
 */
export namespace bendLowerSolve {
  /*
   * An actual instant and its action event clock for a static lower-key query.
   */
  export interface IInstant {
    /*
     * Absolute film second at the start of the observed action.
     */
    start: number;
    /*
     * Local action second at which the lowering is read.
     */
    seconds: number;
    /*
     * The actual action duration and its named event shares.
     */
    timing: Parameters<typeof HumanPhysics.prepare>[3];
    /*
     * Resolver of any bound declared on another action or cue.
     */
    instant?: IAutoMovieMotionHumanActionContext.Instant;
  }
}
