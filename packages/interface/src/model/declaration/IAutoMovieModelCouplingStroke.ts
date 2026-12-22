/**
 * A part that goes a stated way while its leader goes its whole travel, as a
 * revolver's cylinder turns one chamber while the hammer is cocked.
 *
 * The leader states its `travel`. The compiled model publishes the ratio.
 */
export interface IAutoMovieModelCouplingStroke {
  /** Discriminator. */
  type: "stroke";

  /** The id of the joint that leads. */
  id: string;

  /**
   * How far this joint goes meanwhile, in its kind's unit, negative against its
   * own direction. Its own whole `travel` when absent.
   */
  travel?: number;

  /** Whether a state may name this joint instead of its leader. */
  reversible?: boolean;
}
