import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieEngineVector3 } from "../../../math/AutoMovieEngineVector3";

export function project(
  vector: IAutoMovieVector3,
  normal: IAutoMovieVector3,
): IAutoMovieVector3 {
  return AutoMovieEngineVector3.addScaled(
    vector,
    normal,
    -AutoMovieEngineVector3.dot(vector, normal),
  );
}
