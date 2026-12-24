/**
 * A follower whose travel is a constant multiple of its leader's.
 *
 * @template Id How a leader is named.
 */
export interface IAutoMovieAffordanceCouplingRatio<Id = string> {
  /** Discriminant of the ratio coupling. */
  type: "ratio";

  /** The leader, by its affordance id within a model. */
  id: Id;

  /** The follower's travel over the leader's, in the units of the two kinds. */
  ratio: number;

  /** A ratio is not a table. */
  table?: never;

  /**
   * Permits the state to name this follower and derive its leader by division;
   * requires a nonzero ratio. Absent or `false`, only the leader can be driven.
   */
  reversible?: boolean;
}
