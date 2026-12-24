/**
 * A role taken by the members at the given indices.
 *
 * @todo Waits for the engine's schedule of instants with order and distance
 *   constraints and a law of time between them. Then that schedule, and a
 *   seeded distribution of any parameter, replace this type.
 */
export interface IAutoMovieMotionHumanEnsembleRoleIndicesPick {
  /** Discriminator: indices. */
  type: "indices";

  /** The members' indices. */
  indices: readonly number[];

  /** Absent from an indices pick. */
  rank?: never;
}
