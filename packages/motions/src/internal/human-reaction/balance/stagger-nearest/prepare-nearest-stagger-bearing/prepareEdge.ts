import { AutoMovieCoreVector3 } from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { EdgeReader } from "./EdgeReader";

/**
 * One fixed edge's prerequisites.
 */
export function prepareEdge(
  a: IAutoMovieVector3,
  b: IAutoMovieVector3,
): EdgeReader {
  const ab: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(b, a);
  const span: number = AutoMovieCoreVector3.dot(ab, ab);
  if (span === 0) return (): IAutoMovieVector3 => ({ ...a });
  return (point: IAutoMovieVector3): IAutoMovieVector3 => {
    const u: number = Math.min(
      1,
      Math.max(
        0,
        AutoMovieCoreVector3.dot(
          AutoMovieCoreVector3.subtract(point, a),
          ab,
        ) / span,
      ),
    );
    return AutoMovieCoreVector3.add(a, AutoMovieCoreVector3.scale(ab, u));
  };
}
