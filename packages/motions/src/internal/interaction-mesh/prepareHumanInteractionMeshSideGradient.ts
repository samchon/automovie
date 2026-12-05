import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IHumanInteractionMeshSideSide } from "./IHumanInteractionMeshSideSide";
import { prepareHumanInteractionMeshSideAt } from "./prepareHumanInteractionMeshSideAt";

/**
 * The gradient of a side's signed altitude for the barrier model.
 *
 * @param side The side.
 * @returns The reader of its twelve sparse Cartesian derivatives from the
 *   points, x then y then z by point.
 */
export function prepareHumanInteractionMeshSideGradient(
  side: IHumanInteractionMeshSideSide,
): (x: Float64Array) => IGradient {
  const [a, b, c, d] = side.corners.map(prepareHumanInteractionMeshSideAt) as [
    ReturnType<typeof prepareHumanInteractionMeshSideAt>,
    ReturnType<typeof prepareHumanInteractionMeshSideAt>,
    ReturnType<typeof prepareHumanInteractionMeshSideAt>,
    ReturnType<typeof prepareHumanInteractionMeshSideAt>,
  ];
  const area: number = side.area;
  const index: readonly number[] = side.corners.flatMap(
    (i: number): number[] => [3 * i, 3 * i + 1, 3 * i + 2],
  );
  return (x: Float64Array): IGradient => {
    const origin: IAutoMovieVector3 = a(x);
    const e1: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(b(x), origin);
    const e2: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(c(x), origin);
    const e3: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(d(x), origin);
    const gb: IAutoMovieVector3 = AutoMovieEngineVector3.cross(e2, e3);
    const gc: IAutoMovieVector3 = AutoMovieEngineVector3.cross(e3, e1);
    const gd: IAutoMovieVector3 = AutoMovieEngineVector3.cross(e1, e2);
    const ga: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
      AutoMovieEngineVector3.add(AutoMovieEngineVector3.add(gb, gc), gd),
      -1,
    );
    return {
      index,
      coef: [ga, gb, gc, gd].flatMap((g: IAutoMovieVector3): number[] => [
        g.x / area,
        g.y / area,
        g.z / area,
      ]),
    };
  };
}

/**
 * The indexed gradient of one signed altitude.
 */
interface IGradient {
  /**
   * The affine coordinate index of each entry.
   */
  index: readonly number[];

  /**
   * The derivative of the altitude at each coordinate.
   */
  coef: number[];
}
