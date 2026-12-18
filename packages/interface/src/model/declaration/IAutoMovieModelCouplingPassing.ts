import type { IAutoMovieModelAnchor } from "./IAutoMovieModelAnchor";

/**
 * A part that rests until a sliding one has passed it, as a zipper's lips open
 * behind the slider.
 *
 * Both joints state their ranges. This one stays at rest until the leader's
 * point meets the plane, then goes evenly to its full travel.
 */
export interface IAutoMovieModelCouplingPassing {
  /** Discriminator. */
  type: "passing";

  /** The id of the sliding joint that passes. */
  id: string;

  /** The point on a part the leader carries. */
  point: IAutoMovieModelAnchor;

  /** The plane it passes, through this anchor at rest and square to its `+Y`. */
  plane: IAutoMovieModelAnchor;

  /**
   * How far the leader goes from there until this joint has its full travel,
   * metres. A leader whose range ends sooner has it at that end.
   *
   * @exclusiveMinimum 0
   */
  over: number;

  /** Whether a state may name this joint instead of its leader. */
  reversible?: boolean;
}
