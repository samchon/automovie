import type { IAutoMovieMotionHumanCustody } from "../human/custody/IAutoMovieMotionHumanCustody";

/** Wield a held prop by its working point, its line and its edge. */
export interface IAutoMovieMotionHumanPartCustodyTool {
  /** Operation requested by a reached input. */
  readonly type: "custodyTool";

  /** The tool, its holding hand and its working sites. */
  readonly props: IAutoMovieMotionHumanCustody.ITool;
}
