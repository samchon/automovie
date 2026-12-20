import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

const overflowsBinary64 = AutoMovieGeometryMath.overflowsBinary64;

/**
 * Whether a vector this code computed is still representable binary64.
 */
export function representableVector(vector: IAutoMovieVector3): boolean {
  return !(
    overflowsBinary64(vector.x) ||
    overflowsBinary64(vector.y) ||
    overflowsBinary64(vector.z)
  );
}
