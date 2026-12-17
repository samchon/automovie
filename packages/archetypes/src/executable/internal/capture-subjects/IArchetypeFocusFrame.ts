import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * A close view of one feature of a drawn member, for inspection only: it has no
 * contact meaning and nothing of it is drawn.
 */
export interface IArchetypeFocusFrame {
  /** The feature, in the space its parts were measured in, metres. */
  point: IAutoMovieVector3;

  /** Unit direction from the feature to the eye. */
  direction: IAutoMovieVector3;

  /** Radius of the sphere round the point that the view holds, metres. */
  size: number;
}
