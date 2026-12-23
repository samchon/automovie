import type { IAutoMovieRigCoordinate } from "./IAutoMovieRigCoordinate";

/**
 * One turn or length that several joints divide.
 *
 * It is addressed like a joint with one coordinate, whose value is the sum of
 * its parts. When one part meets its range, the others take up the rest in
 * proportion.
 */
export interface IAutoMovieRigShare {
  /** Id among joints, shares and channels. */
  readonly id: string;

  /**
   * The parts.
   *
   * @minItems 2
   */
  readonly parts: readonly IAutoMovieRigShare.IPart[];
}
export namespace IAutoMovieRigShare {
  /** One joint's part. */
  export interface IPart {
    /** The coordinate. */
    readonly coordinate: IAutoMovieRigCoordinate;

    /**
     * Its share of the whole. All shares of one division are stated and sum to
     * 1, or all are absent. The parts then have the least sum of their `comfort`,
     * and where no part states it, each takes what the inertia behind it lets it.
     */
    readonly share?: number;
  }
}
