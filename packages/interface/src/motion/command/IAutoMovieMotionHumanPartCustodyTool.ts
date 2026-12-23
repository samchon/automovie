import type { IAutoMovieMotionHumanCustody } from "../human/custody/IAutoMovieMotionHumanCustody";

/**
 * Wield a held prop by its working point, its line and its edge.
 *
 * @todo Waits for the engine's program that sets goals, begins and ends
 *   constraints, follows paths and applies forces. Then those operations over
 *   declared sites replace this operand.
 */
export interface IAutoMovieMotionHumanPartCustodyTool {
  /** Operation requested by a reached input. */
  readonly type: "custodyTool";

  /** The tool, its holding hand and its working sites. */
  readonly props: IAutoMovieMotionHumanCustody.ITool;
}
