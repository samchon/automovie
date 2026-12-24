import type { IAutoMoviePhysicalSegment } from "@automovie/interface";

/** One rigid part as the rays of a surface read it. Its mass plays no part. */
export interface IHumanoidSurfaceSegment extends Pick<
  IAutoMoviePhysicalSegment,
  "bone" | "neutral" | "shapes"
> {}
