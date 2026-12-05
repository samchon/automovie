import type { IAutoMovieVector3 } from "@automovie/interface";

/** A staged wall's face, as cover reads it, in world metres. */
export interface ICoverFace {
  /** The face's centre on the floor. */
  center: IAutoMovieVector3;

  /** Its outward horizontal unit normal. */
  normal: IAutoMovieVector3;

  /** Its horizontal unit length axis, toward its `right` end. */
  axis: IAutoMovieVector3;

  /** Half its length, metres. */
  half: number;
}
