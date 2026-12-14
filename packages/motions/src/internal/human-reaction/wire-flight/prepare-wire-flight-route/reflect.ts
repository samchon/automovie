import { AutoMovieCoreVector3 } from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";

export function reflect(
  end: IAutoMovieVector3,
  next: IAutoMovieVector3,
): IAutoMovieVector3 {
  return AutoMovieCoreVector3.subtract(
    AutoMovieCoreVector3.scale(end, 2),
    next,
  );
}
