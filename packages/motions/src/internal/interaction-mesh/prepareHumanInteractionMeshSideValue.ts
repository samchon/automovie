import { AutoMovieCoreVector3 } from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IHumanInteractionMeshSideSide } from "./IHumanInteractionMeshSideSide";
import { humanInteractionMeshSideTriple } from "./humanInteractionMeshSideTriple";
import { prepareHumanInteractionMeshSideAt } from "./prepareHumanInteractionMeshSideAt";

/**
 * A side's oriented determinant divided by the reference face area.
 *
 * @param side The side.
 * @returns The reader of the metres, positive where the side is kept, from
 *   the points, x then y then z by point.
 */
export function prepareHumanInteractionMeshSideValue(
  side: IHumanInteractionMeshSideSide,
): (x: Float64Array) => number {
  const [i, j, k, l] = side.corners;
  const a = prepareHumanInteractionMeshSideAt(i);
  const b = prepareHumanInteractionMeshSideAt(j);
  const c = prepareHumanInteractionMeshSideAt(k);
  const d = prepareHumanInteractionMeshSideAt(l);
  const area: number = side.area;
  return (x: Float64Array): number => {
    const p: IAutoMovieVector3 = a(x);
    return (
      humanInteractionMeshSideTriple(
        AutoMovieCoreVector3.subtract(b(x), p),
        AutoMovieCoreVector3.subtract(c(x), p),
        AutoMovieCoreVector3.subtract(d(x), p),
      ) / area
    );
  };
}
