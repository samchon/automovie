import type { AutoMovieMotionHumanEnsembleRoleRank } from "./AutoMovieMotionHumanEnsembleRoleRank";

/**
 * A role taken by a rank's members.
 *
 * @todo Waits for the engine's schedule of instants with order and distance
 *   constraints and a law of time between them. Then that schedule, and a
 *   seeded distribution of any parameter, replace this type.
 */
export interface IAutoMovieMotionHumanEnsembleRoleRankPick {
  /** Discriminator: a rank. */
  type: "rank";

  /** The rank. */
  rank: AutoMovieMotionHumanEnsembleRoleRank;

  /** Absent from a rank pick. */
  indices?: never;
}
