import type { IAutoMovieRigCoordinate } from "../../rig/IAutoMovieRigCoordinate";

/**
 * How easy the poses of one body were for it, played and before its corrections.
 *
 * It compares two movements of one body to one set of wishes. It never compares two
 * bodies and is no measure of what looks natural: the easiest movement is to stand
 * still. So nothing fails because of it.
 */
export interface IAutoMovieStagingReportComfort {
  /** Id of the body. */
  readonly body: string;

  /** The played motion. */
  readonly played: IAutoMovieStagingReportComfort.IValue;

  /**
   * The motion as its base or its laid way had it, or `null` where there was none.
   */
  readonly laid: IAutoMovieStagingReportComfort.IValue | null;
}
export namespace IAutoMovieStagingReportComfort {
  /** The values of one motion over the life of the body. */
  export interface IValue {
    /** Mean of the measure `comfort`. */
    readonly mean: number;

    /** Its greatest value. */
    readonly most: number;

    /** The second of the greatest value. */
    readonly at: number;

    /** The coordinate that adds most to it at that second. */
    readonly coordinate: IAutoMovieRigCoordinate;

    /**
     * Integral over time of the squared accelerations with the costs of the
     * coordinates, per second cubed. An impact adds nothing.
     */
    readonly change: number;
  }
}
