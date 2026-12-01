import type { IAutoMovieMotionHumanUseTool } from "./IAutoMovieMotionHumanUseTool";

/**
 * A used tool's offer: the tool's work.
 *
 * @todo Delete once every command returns
 *   `IAutoMovieMotionHumanPreparedPart`: it holds functions that run while the
 *   motion plays.
 */
export interface IAutoMovieMotionHumanActionPlanTooled {
  /** The family. */
  family: "useTool";

  /** The tool. */
  tool: IAutoMovieMotionHumanUseTool.IPlan["tool"];
}
