/** A role taken by the members at the given indices. */
export interface IAutoMovieMotionHumanEnsembleRoleIndicesPick {
  /** Discriminator: indices. */
  type: "indices";

  /** The members' indices. */
  indices: readonly number[];

  /** Absent from an indices pick. */
  rank?: never;
}
