import type { IAutoMovieEnvironmentOpeningFill } from "./IAutoMovieEnvironmentOpeningFill";
import type { IAutoMovieEnvironmentSpan } from "./IAutoMovieEnvironmentSpan";
import type { IAutoMovieEnvironmentWallReference } from "./IAutoMovieEnvironmentWallReference";

/**
 * A hole through one wall, with or without something in it.
 *
 * It lies wholly inside its wall and apart from the wall's other openings.
 * Otherwise only the part inside the wall is cut, and a finding gives the length
 * that is missing. Where its sill is 0, its threshold
 * joins the two floors over the widest way that whatever fills it leaves open as it
 * stands. A shut leaf leaves none.
 */
export interface IAutoMovieEnvironmentOpening {
  /** Id, unique among the storey's rooms and openings. */
  id: string;

  /** What it is called in the building's record, such as `door` or `window`. */
  kind: string;

  /** The wall it goes through. Exactly one straight wall must match. */
  wall: IAutoMovieEnvironmentWallReference;

  /**
   * Where it lies along the wall's `+X`, between the corners of the wall's centre
   * line; in the middle when absent.
   */
  along?: IAutoMovieEnvironmentSpan;

  /**
   * Height of its foot above the finished floor, metres; 0 when absent.
   *
   * @minimum 0
   */
  sill?: number;

  /** Its size, stated alone or by the model that fills it. */
  fill: IAutoMovieEnvironmentOpeningFill;
}
