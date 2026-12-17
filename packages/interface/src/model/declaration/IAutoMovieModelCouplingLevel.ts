import type { IAutoMovieModelAnchor } from "./IAutoMovieModelAnchor";

/**
 * A turning part that rests on a rising one, as a cannon's breech does on its
 * elevating screw: a point of the first keeps the height of a point of the
 * second.
 *
 * The turning joint states its range.
 */
export interface IAutoMovieModelCouplingLevel {
  /** Discriminator. */
  type: "level";

  /** The id of the joint that raises the second point in a straight line. */
  id: string;

  /** The point on a part this joint carries. */
  point: IAutoMovieModelAnchor;

  /** The point on a part the leader carries, as high as `point` at rest. */
  against: IAutoMovieModelAnchor;

  /**
   * Degrees of this joint between two rows of the published table. The ends of
   * its range are rows too.
   *
   * @exclusiveMinimum 0
   */
  step: number;

  /** Whether a state may name this joint instead of its leader. */
  reversible?: boolean;
}
