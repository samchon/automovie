import type { IAutoMovieVector2 } from "../../geometry/primitive/IAutoMovieVector2";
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

  /**
   * The wall it goes through: exactly one straight wall, or the chain of them that
   * the two ends of the reference's `edge` bound, as round a tower. What fills it
   * stands flat in the wall at its middle.
   */
  wall: IAutoMovieEnvironmentWallReference;

  /**
   * Where it lies along the wall's `+X`, between the corners of the wall's centre
   * line, or along the whole chain laid flat; in the middle when absent.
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

  /**
   * The hole that is cut, as a ring of corners in the face of the wall, metres: `x`
   * along the wall from the opening's middle and `y` up from its foot. An arch or an
   * oculus takes a corner for each piece of its curve. Absent, it is the rectangle
   * of the fill's size.
   *
   * @minItems 3
   */
  outline?: readonly IAutoMovieVector2[];
}
