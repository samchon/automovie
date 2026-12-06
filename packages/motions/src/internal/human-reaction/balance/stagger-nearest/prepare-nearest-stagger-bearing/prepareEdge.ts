import type { IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { EdgeReader } from "./EdgeReader";

/**
 * One fixed edge's prerequisites.
 */
export function prepareEdge(a: IAutoMovieVector3, b: IAutoMovieVector3): EdgeReader {
  const ab: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(b, a);
  const span: number = AutoMovieEngineVector3.dot(ab, ab);
  if (span === 0) {
    const at: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      a,
      AutoMovieEngineVector3.scale(ab, 0),
    );
    return (): IAutoMovieVector3 => ({ ...at });
  }
  return (point: IAutoMovieVector3): IAutoMovieVector3 => {
    const u: number = Math.min(
      1,
      Math.max(
        0,
        AutoMovieEngineVector3.dot(
          AutoMovieEngineVector3.subtract(point, a),
          ab,
        ) / span,
      ),
    );
    return AutoMovieEngineVector3.add(a, AutoMovieEngineVector3.scale(ab, u));
  };
}
