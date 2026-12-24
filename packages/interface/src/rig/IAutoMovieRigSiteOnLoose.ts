import type { IAutoMovieQuaternion } from "../geometry/primitive/IAutoMovieQuaternion";

/** A site that follows the matter of a loose part. */
export interface IAutoMovieRigSiteOnLoose {
  /** The variant. */
  readonly type: "loose";

  /** The loose part. */
  readonly id: string;

  /**
   * The points of the part that carry it with their weights, which sum to 1.
   * The site's origin is their weighted mean. Its attitude follows the matter
   * around them.
   *
   * @minItems 1
   */
  readonly points: readonly IAutoMovieRigSiteOnLoose.IPoint[];

  /**
   * Attitude of the site at rest, in the axes in which the places of the part are
   * stated. Absent, the site has these axes.
   */
  readonly rotation?: IAutoMovieQuaternion;
}
export namespace IAutoMovieRigSiteOnLoose {
  /** One carrying point. */
  export interface IPoint {
    /**
     * Number of the point in the loose part.
     *
     * @minimum 0
     * @multipleOf 1
     */
    readonly index: number;

    /** Its weight. */
    readonly weight: number;
  }
}
