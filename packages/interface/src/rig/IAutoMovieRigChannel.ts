import type { AutoMovieStagingUnit } from "../staging/term/AutoMovieStagingUnit";
import type { IAutoMovieRigRange } from "./IAutoMovieRigRange";

/** A named scalar that drives a shape, a light or another output, but no link. */
export interface IAutoMovieRigChannel {
  /** Id among joints, shares and channels. */
  readonly id: string;

  /** Unit of its value. */
  readonly unit: AutoMovieStagingUnit;

  /** Admitted values. `null` states that there is no bound. */
  readonly range: IAutoMovieRigRange | null;

  /** The value taken when nothing else asks for one. */
  readonly rest: number;

  /**
   * Greatest change per second. Absent, no limit is stated and none is assumed.
   *
   * @exclusiveMinimum 0
   */
  readonly speed?: number;

  /**
   * Greatest error of its value that counts as none, in its unit. Absent, the
   * tolerance of the staging for metres, degrees and seconds, and a thousandth of the
   * range for any other unit. Without a range it is then `missing` where a curve has
   * to be approximated.
   *
   * @exclusiveMinimum 0
   */
  readonly tolerance?: number;
}
