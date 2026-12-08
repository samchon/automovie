import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

/**
 * The wearer's T-pose rest joints in canonical world metres, its bone records
 * and its anthropometric measure.
 */
export type IAssembleCostumeArmourWearer = Pick<
  IAutoMovieMotionHumanBody,
  "rest" | "bones" | "measure"
>;
