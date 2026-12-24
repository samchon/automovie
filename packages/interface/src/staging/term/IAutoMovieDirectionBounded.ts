import type { IAutoMovieStagingScalar } from "./IAutoMovieStagingScalar";

/** Free between two values. At least one of them is given. */
export interface IAutoMovieDirectionBounded {
  /** The variant. */
  readonly type: "bounded";

  /** Least value, metres or degrees. Absent, no lower bound. */
  readonly least?: IAutoMovieStagingScalar;

  /** Greatest value, metres or degrees. Absent, no upper bound. */
  readonly most?: IAutoMovieStagingScalar;
}
