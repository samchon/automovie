import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieCoreVector3 } from "../../../math/algebra/AutoMovieCoreVector3";

export function project(
  vector: IAutoMovieVector3,
  normal: IAutoMovieVector3,
): IAutoMovieVector3 {
  return AutoMovieCoreVector3.addScaled(
    vector,
    normal,
    -AutoMovieCoreVector3.dot(vector, normal),
  );
}
