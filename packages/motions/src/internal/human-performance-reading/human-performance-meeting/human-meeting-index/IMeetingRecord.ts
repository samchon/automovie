import type { IAutoMovieMotionHumanPerformanceState } from "@automovie/interface";

/** The planning index also knows the action that first agreed this meeting. */
export interface IMeetingRecord extends IAutoMovieMotionHumanPerformanceState.IMeetingRecord {
  /** The action's anchor, when another action can align with it. */
  anchor?: string;
}
