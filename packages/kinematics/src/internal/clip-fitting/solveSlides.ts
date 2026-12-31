import {
  AutoMovieGeometryMath,
  AutoMovieGeometryVector3,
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
    },
  );
  const shifts = directions.map(() => 0);
  for (let k = 0; k < found.numericalRank; ++k) {
    const left = found.leftColumns[k]!;
    const along = AutoMovieGeometryVector3.dot({ x: left[0]!, y: left[1]!, z: left[2]! }, wanted);
    const right = found.rightColumns[k]!;
    const divisor = found.singularValues[k]!;
    for (let i = 0; i < shifts.length; ++i)
      shifts[i] = shifts[i]! + right[i]! * along / divisor;
  }
  return shifts;
}
