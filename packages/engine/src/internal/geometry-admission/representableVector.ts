import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieEngineMath } from "../../math/AutoMovieEngineMath";

/**
 * Whether a vector this code computed is still representable binary64.
 */
export function representableVector(vector: IAutoMovieVector3): boolean {
  return !(
    AutoMovieEngineMath.overflowsBinary64(vector.x) ||
    AutoMovieEngineMath.overflowsBinary64(vector.y) ||
    AutoMovieEngineMath.overflowsBinary64(vector.z)
  );
}
