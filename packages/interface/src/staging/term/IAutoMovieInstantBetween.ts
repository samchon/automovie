import type { IAutoMovieStagingNumber } from "../number/IAutoMovieStagingNumber";
import type { IAutoMovieInstantNamed } from "./IAutoMovieInstantNamed";
import type { IAutoMovieInstantReference } from "./IAutoMovieInstantReference";

/** The moment at a share of the time between two others. */
export interface IAutoMovieInstantBetween {
  /** The variant. */
  readonly type: "between";

  /** Share 0. */
  readonly from: IAutoMovieInstantReference;

  /** Share 1. */
  readonly to: IAutoMovieInstantReference;

  /**
   * Share of the time from `from` to `to`, at most 1 unless `passed` is named.
   *
   * @minimum 0
   */
  readonly share: IAutoMovieStagingNumber;

  /**
   * Divide the share by this positive total before locating it. Absent, 1.
   *
   * @exclusiveMinimum 0
   */
  readonly of?: IAutoMovieStagingNumber;

  /**
   * The instant at the end of this pass. When the two moments are the
   * begin and end of an enclosing cycle, "cycle" uses its own pass ends
   * at the reader's phase without a separate instant. Above one pass,
   * count complete passes and the share of the next one, up to the end
   * of the cycle. Absent, the share lies within the two named moments.
   */
  readonly passed?: Pick<IAutoMovieInstantNamed, "id" | "type"> | "cycle";
}
