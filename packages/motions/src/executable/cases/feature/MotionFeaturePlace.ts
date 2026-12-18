import type { IAutoMovieVector3 } from "@automovie/interface";

/** A point read at a film second, or why the film does not show it. */
export type MotionFeaturePlace =
  | {
      /** World metres. */
      point: IAutoMovieVector3;
      /** The outward normal of its surface; none for a joint or a bare point. */
      normal?: IAutoMovieVector3;
    }
  | string;
