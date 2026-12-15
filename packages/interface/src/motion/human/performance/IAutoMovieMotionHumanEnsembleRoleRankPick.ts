import type { AutoMovieMotionHumanEnsembleRoleRank } from "./AutoMovieMotionHumanEnsembleRoleRank";

/** A role taken by a rank's members. */
export interface IAutoMovieMotionHumanEnsembleRoleRankPick {
  /** Discriminator: a rank. */
  type: "rank";

  /** The rank. */
  rank: AutoMovieMotionHumanEnsembleRoleRank;

  /** Absent from a rank pick. */
  indices?: never;
}
