import type { AutoMovieVector3Tuple } from "@automovie/interface";
import { AutoMovieEngineSolidVector } from "../../../geometry/AutoMovieEngineSolidVector";

/**
 * Rodrigues rotation about an admitted unit axis.
 */
export function rotate(
  a: AutoMovieVector3Tuple,
  axis: AutoMovieVector3Tuple,
  angle: number,
): AutoMovieVector3Tuple {
  const c: number = Math.cos(angle);
  const s: number = Math.sin(angle);
  return AutoMovieEngineSolidVector.add(
    AutoMovieEngineSolidVector.add(
      AutoMovieEngineSolidVector.scale(a, c),
      AutoMovieEngineSolidVector.scale(
        AutoMovieEngineSolidVector.cross(axis, a),
        s,
      ),
    ),
    AutoMovieEngineSolidVector.scale(
      axis,
      AutoMovieEngineSolidVector.dot(axis, a) * (1 - c),
    ),
  );
}
