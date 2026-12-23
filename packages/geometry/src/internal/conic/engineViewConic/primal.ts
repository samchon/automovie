
import { projectedPatch } from "./projectedPatch";
import type { IAutoMovieConicFieldJet } from "../../../geometry/curve/IAutoMovieConicFieldJet";
import type { IAutoMovieViewConic } from "../../../geometry/loft/IAutoMovieViewConic";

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
