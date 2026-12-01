import type { IAutoMovieMotionHumanUseTool } from "./IAutoMovieMotionHumanUseTool";

/** A used tool's offer: the tool's work. */
export interface IAutoMovieMotionHumanActionPlanTooled {
  /** The family. */
  family: "useTool";

  /** The tool. */
  tool: IAutoMovieMotionHumanUseTool.IPlan["tool"];
}
