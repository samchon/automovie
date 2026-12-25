import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";

/** How the face that carries a planting lies, whatever carries it. */
export interface IAutoMoviePlantingSupportFace {
  /**
   * Outward normal of the face in the world, of any length but 0. The angle of a
   * plant's {@link IAutoMoviePlantingFooting.slope} is measured from it; without it,
   * a finding tells that the angle is not known.
   */
  normal?: IAutoMovieVector3;
}
