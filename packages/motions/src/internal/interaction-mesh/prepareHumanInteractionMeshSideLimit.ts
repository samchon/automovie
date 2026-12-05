import {
  AutoMovieEngineCurve,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IHumanInteractionMeshSideSide } from "./IHumanInteractionMeshSideSide";
import { humanInteractionMeshSideTriple } from "./humanInteractionMeshSideTriple";
import { prepareHumanInteractionMeshSideAt } from "./prepareHumanInteractionMeshSideAt";

/**
 * Largest admissible fraction of a Cartesian step.
 *
 * @param sides The recorded elements.
 * @returns The reader of one, or the first conservative compression event on
 *   the step, from the orientation-preserving iterate and the proposed
 *   Cartesian displacement.
 */
export function prepareHumanInteractionMeshSideLimit(
  sides: readonly IHumanInteractionMeshSideSide[],
): (x: Float64Array, step: Float64Array) => number {
  const corners = sides.map(
    ({ corners: [a, b, c, d] }: IHumanInteractionMeshSideSide) => ({
      a: prepareHumanInteractionMeshSideAt(a),
      b: prepareHumanInteractionMeshSideAt(b),
      c: prepareHumanInteractionMeshSideAt(c),
      d: prepareHumanInteractionMeshSideAt(d),
    }),
  );
  return (x: Float64Array, step: Float64Array): number => {
    let fraction: number = 1;
    for (const { a, b, c, d } of corners) {
      const origin: IAutoMovieVector3 = a(x);
      const move: IAutoMovieVector3 = a(step);
      const e1: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        b(x),
        origin,
      );
      const e2: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        c(x),
        origin,
      );
      const e3: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        d(x),
        origin,
      );
      const f1: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        e1,
        AutoMovieEngineVector3.scale(
          AutoMovieEngineVector3.subtract(b(step), move),
          fraction,
        ),
      );
      const f2: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        e2,
        AutoMovieEngineVector3.scale(
          AutoMovieEngineVector3.subtract(c(step), move),
          fraction,
        ),
      );
      const f3: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        e3,
        AutoMovieEngineVector3.scale(
          AutoMovieEngineVector3.subtract(d(step), move),
          fraction,
        ),
      );
      const initial: number = humanInteractionMeshSideTriple(e1, e2, e3);
      const floor: number = (1 - COMPRESSION) * initial;
      const coefficients: number[] = [
        initial - floor,
        (humanInteractionMeshSideTriple(f1, e2, e3) + humanInteractionMeshSideTriple(e1, f2, e3) + humanInteractionMeshSideTriple(e1, e2, f3)) / 3 -
          floor,
        (humanInteractionMeshSideTriple(e1, f2, f3) + humanInteractionMeshSideTriple(f1, e2, f3) + humanInteractionMeshSideTriple(f1, f2, e3)) / 3 -
          floor,
        humanInteractionMeshSideTriple(f1, f2, f3) - floor,
      ];
      if (coefficients.every((v: number): boolean => v > 0)) continue;
      const scale: number = Math.max(...coefficients.map(Math.abs));
      const root: number | undefined = AutoMovieEngineCurve.rootsCubicBernstein64(
        coefficients.map((v: number): number => v / scale),
      )[0];
      if (root !== undefined) fraction *= root;
      if (fraction === 0) break;
    }
    return fraction;
  };
}

/**
 * Fraction of an element's current volume it may lose in one feasible step
 * (Li et al. 2020 technical supplement §4).
 */
const COMPRESSION: number = 0.8;
