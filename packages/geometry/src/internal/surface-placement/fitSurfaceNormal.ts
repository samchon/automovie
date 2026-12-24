import type {
  IAutoMovieSingularDecomposition,
  IAutoMovieVector3,
} from "@automovie/interface";

import { decomposeSingularMatrix } from "../dense-linear-algebra/matrixReduction/decomposeSingularMatrix";
import { add, cross, dot, scale } from "../vectors/vector3";
import type { ISurfaceNormalFit } from "./ISurfaceNormalFit";

/**
 * Normal of the plane through the centroid that lies closest to centred points
 * in the sum of squared distances: the direction in which they spread least.
 *
 * Undefined when a second direction spreads as little, to half the digits of
 * binary64, because no single plane fits then.
 */
export function fitSurfaceNormal(
  centred: readonly IAutoMovieVector3[],
): ISurfaceNormalFit | undefined {
  const fit: IAutoMovieSingularDecomposition = decomposeSingularMatrix(
    centred.map(({ x, y, z }: IAutoMovieVector3): number[] => [x, y, z]),
    {
      maxEntries: 3 * centred.length,
      maxSweeps: 64,
      orthogonalityTolerance: 256 * Number.EPSILON,
    },
  );
  const most: number = fit.singularValues[0]!;
  if (
    !(
      fit.singularValues[1]! - fit.singularValues[2]! >
      Math.sqrt(Number.EPSILON) * most
    )
  )
    return undefined;
  const least: readonly number[] = fit.rightColumns[2]!;
  const normal: IAutoMovieVector3 = {
    x: least[0]!,
    y: least[1]!,
    z: least[2]!,
  };
  // Shares of the largest spread keep the products representable.
  const shares: IAutoMovieVector3[] = centred.map(
    ({ x, y, z }: IAutoMovieVector3): IAutoMovieVector3 => ({
      x: x / most,
      y: y / most,
      z: z / most,
    }),
  );
  let area: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  for (let i: number = 0; i < shares.length; i++)
    area = add(area, cross(shares[i]!, shares[(i + 1) % shares.length]!));
  const winding: number = dot(area, normal);
  return {
    normal: winding < 0 ? scale(normal, -1) : normal,
    wound: Math.abs(winding) > 64 * shares.length * Number.EPSILON,
  };
}
