import type { IAutoMovieConicFieldJet, IAutoMovieConicHermite, IAutoMovieViewConic } from "@automovie/interface";

/** Project prepared algebra-valued geometry to numeric lookup data. */
export function primal<T>(
  ops: IAutoMovieConicFieldJet.IAlgebra<T>,
  curve: IAutoMovieViewConic.ICurve<T>,
): IAutoMovieViewConic.ICurve {
  return {
    failure: curve.failure,
    quarters: curve.quarters.map(
      (
        arc: IAutoMovieViewConic.IQuarter<T>,
      ): IAutoMovieViewConic.IQuarter => ({
        extents: [ops.value(arc.extents[0]), ops.value(arc.extents[1])],
        shoulder: ops.value(arc.shoulder),
        start: projectedPatch(ops, arc.start),
        end: projectedPatch(ops, arc.end),
        parameters: [...arc.parameters],
        guides: [ops.value(arc.guides[0]), ops.value(arc.guides[1])],
        curvatures: [
          ops.value(arc.curvatures[0]),
          ops.value(arc.curvatures[1]),
        ],
      }),
    ),
  };
}

/** Copy one prepared patch's primal values without repeating preparation. */
function projectedPatch<T>(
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
