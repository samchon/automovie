/** What the mass over a load is asked for along one level direction. */
export interface ILoadAsk {
  /** The direction, a unit. */
  readonly x: number;
  readonly z: number;

  /** How far the mass goes along with each node, for a way of 1. */
  readonly gains: readonly number[] | ReadonlyMap<number, number>;

  /** How far it still has to go, metres. */
  readonly miss: number;

  /** Permitted change along this direction in a constrained pressure fit, metres. */
  readonly within?: readonly [least: number, most: number];

  /** Metres, above 0, by which it may be missed beyond the least miss that the supports allow. */
  readonly spare: number;

  /** What the square of a miss costs beside that of a way of all nodes. */
  readonly weight: number;

  /** Its place in the order. One of a lower number is met as far as the supports allow before one of a higher number is asked. */
  readonly rank: number;
}
