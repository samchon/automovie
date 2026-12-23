import type { IAutoMovieConicFieldJet } from "../../../geometry/curve/IAutoMovieConicFieldJet";
import type { IAutoMovieConicHermite } from "../../../geometry/curve/IAutoMovieConicHermite";


/** Copy one prepared patch's primal values without repeating preparation. */
export function projectedPatch<T>(
  ops: IAutoMovieConicFieldJet.IAlgebra<T>,
  patch: IAutoMovieConicHermite.IPatch<T> | null,
): IAutoMovieConicHermite.IPatch | null {
  return patch === null
    ? null
    : {
        extent: ops.value(patch.extent),
        deficit: ops.value(patch.deficit),
        height: ops.value(patch.height),
        native: ops.value(patch.native),
        angle: patch.angle,
        curvature: ops.value(patch.curvature),
        points: patch.points.map(
          (point: readonly [T, T]): readonly [number, number] => [
            ops.value(point[0]),
            ops.value(point[1]),
          ],
        ),
        weights: patch.weights.map((weight: T): number => ops.value(weight)),
      };
}
