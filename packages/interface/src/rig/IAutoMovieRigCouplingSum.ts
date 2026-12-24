import type { IAutoMovieRigCoordinate } from "./IAutoMovieRigCoordinate";
import type { IAutoMovieRigRange } from "./IAutoMovieRigRange";

/**
 * A weighted sum of coordinates that stays in a range.
 *
 * Equal bounds make one coordinate follow the others, at a fixed ratio.
 * Unequal bounds are a range that the coordinates share.
 */
export interface IAutoMovieRigCouplingSum {
  /** The variant. */
  readonly type: "sum";

  /** Id among the couplings. */
  readonly id: string;

  /**
   * The summands.
   *
   * @minItems 2
   */
  readonly terms: readonly IAutoMovieRigCouplingSum.ITerm[];

  /** Bounds of the sum, in the unit that the factors give it. */
  readonly range: IAutoMovieRigRange;

  /**
   * One of the coordinates, when what pushes it does not move the others, because the gear
   * between them bears it. Absent, it does. The places of all are the same either way.
   */
  readonly holds?: IAutoMovieRigCoordinate;
}
export namespace IAutoMovieRigCouplingSum {
  /** One coordinate times its factor. */
  export interface ITerm {
    /** The coordinate. */
    readonly coordinate: IAutoMovieRigCoordinate;

    /** Its factor, not 0. */
    readonly factor: number;
  }
}
