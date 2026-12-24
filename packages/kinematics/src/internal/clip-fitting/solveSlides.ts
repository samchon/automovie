import {
  AutoMovieGeometryMath,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieSingularDecomposition,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * The shifts along some directions whose sum is nearest to a wanted one.
 *
 * Where several answers are equally near, the one with the least sum of squares counts,
 * so parallel directions share a shift equally.
 */
export function solveSlides(
  directions: readonly IAutoMovieVector3[],
  wanted: IAutoMovieVector3,
): readonly number[] {
  const found: IAutoMovieSingularDecomposition = AutoMovieGeometryMath.decomposeSingularMatrix(
    [
      directions.map(({ x }) => x),
      directions.map(({ y }) => y),
      directions.map(({ z }) => z),
    ],
    {
      maxEntries: Math.max(
        9,
        directions.length * directions.length,
        3 * directions.length,
      ),
      maxSweeps: 64,
      orthogonalityTolerance: 256 * Number.EPSILON,
    },
  );
  return directions.map((_, index) => {
    let shift: number = 0;
    for (let k: number = 0; k < found.numericalRank; ++k) {
      const left: readonly number[] = found.leftColumns[k]!;
      const along: number = V.dot(
        { x: left[0]!, y: left[1]!, z: left[2]! },
        wanted,
      );
      shift += (found.rightColumns[k]![index]! * along) / found.singularValues[k]!;
    }
    return shift;
  });
}
