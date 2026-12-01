import type { IAutoMovieCaptureFindingDiff } from "./IAutoMovieCaptureFindingDiff";

/** Both rounds' findings, compared identity by identity. */
export interface IAutoMovieCaptureFindingDiffCompared {
  /** Both rounds recorded diagnostics and their findings were compared. */
  success: true;
  /**
   * Whether this round's errors got worse, better or stayed the same against
   * the earlier round's.
   */
  outcome: "worse" | "better" | "same";
  /**
   * One entry per finding identity of either round: this round's in first
   * observation order, then those only the earlier round has.
   */
  entries: IAutoMovieCaptureFindingDiff.IEntry[];
}
