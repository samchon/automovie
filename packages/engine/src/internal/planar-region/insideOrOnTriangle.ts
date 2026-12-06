import type { IAutoMovieProfilePoint } from "@automovie/interface";

import { AutoMovieEngineGeometry } from "../../geometry/AutoMovieEngineGeometry";
import { AutoMovieEnginePlanarEpsilon } from "../../geometry/AutoMovieEnginePlanarEpsilon";

/**
 * Is the point inside or on the counter-clockwise triangle `a b c`?
 */
export function insideOrOnTriangle(
  a: IAutoMovieProfilePoint,
  b: IAutoMovieProfilePoint,
  c: IAutoMovieProfilePoint,
  point: IAutoMovieProfilePoint,
): boolean {
  return (
    AutoMovieEngineGeometry.planarCross(a, b, point) >= -AutoMovieEnginePlanarEpsilon &&
    AutoMovieEngineGeometry.planarCross(b, c, point) >= -AutoMovieEnginePlanarEpsilon &&
    AutoMovieEngineGeometry.planarCross(c, a, point) >= -AutoMovieEnginePlanarEpsilon
  );
}
