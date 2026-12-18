import type {
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanPreparedCuts,
} from "@automovie/interface";

/** One pair of bilateral contacts and its legal cuts. */
export interface IApparatusSupport {
  /** The limb that bears on each side. */
  effector: "hand" | "foot";

  /** Whether it grips or bears. */
  kind: "grip" | "bear";

  /** The base the hold ends on; read from the contacts when absent. */
  ends?: IAutoMovieMotionHumanBase.Kind;

  /** The cuts out of the hold. */
  interrupts: IAutoMovieMotionHumanPreparedCuts;
}
