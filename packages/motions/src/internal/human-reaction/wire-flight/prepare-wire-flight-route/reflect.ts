import type { IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieEngineVector3 } from "@automovie/engine";

export function reflect(
  end: IAutoMovieVector3,
  next: IAutoMovieVector3,
): IAutoMovieVector3 {
  return AutoMovieEngineVector3.subtract(
    AutoMovieEngineVector3.scale(end, 2),
    next,
  );
}
