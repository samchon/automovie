import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

import type { IPropRead } from "./IPropRead";

/** The context with its settled preparation. */
export interface IResult {
  context: IAutoMovieMotionHumanActionContext;
  rebase: (
    placed: IAutoMovieMotionHumanActionContext,
    offset: number,
  ) => IAutoMovieMotionHumanActionContext;
  settle: <T>(
    placed: IAutoMovieMotionHumanActionContext,
    read: (context: IAutoMovieMotionHumanActionContext) => T,
  ) => T;
  /** First context read that requires the final placement, in execution order. */
  settlementDependency: () =>
    | "forces" | "scheduledTime" | "propAim" | "personAim" | "travelPeers"
    | "performer" | "ownRoot" | "ownPosture" | "meeting" | "jointTiming"
    | "action" | "aheadDemand" | "entity" | undefined;
  readProps: () => readonly IPropRead[];
  /**
   * Close the placement's read journal and take its check
   * (`IHumanReadJournal.recheck`): none once the preparation read an input
   * the journal cannot read again, and none for an overlay.
   */
  recheckReads: () => (() => boolean) | undefined;
}
