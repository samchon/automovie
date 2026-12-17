import { AutoMovieCoreQuaternion } from "@automovie/core";
import type {
  IAutoMovieMotionHumanBodyFitTypes,
  IAutoMovieMotionHumanJacobian,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_BODY_FIT_BAND } from "./HUMAN_BODY_FIT_BAND";
import type { IHumanBodyFitMeritEvaluation } from "./IHumanBodyFitMeritEvaluation";

/**
 * Solve a common world translation without building a Jacobian.
 * Fixed orientations and same-body offsets are invariant under translation.
 * A moving anchor, a partial local axis, or incompatible contact offsets
 * still need the coupled solver. The caller checks the full moved reading.
 *
 * @param variables The coordinates allowed to move in this fit.
 * @returns A displaced coordinate vector, or no candidate.
 */
export function prepareSupportTranslation(
  variables: readonly IAutoMovieMotionHumanJacobian.IVariable[],
): (
  seed: Float64Array,
  targets: readonly IAutoMovieMotionHumanBodyFitTypes.ITarget[],
  opening: IHumanBodyFitMeritEvaluation,
) => Float64Array | undefined {
  const index: Partial<Record<"x" | "y" | "z", number>> = {};
  for (const [i, variable] of variables.entries())
    if (variable.kind === "place") index[variable.axis] = i;
  return (
    seed: Float64Array,
    targets: readonly IAutoMovieMotionHumanBodyFitTypes.ITarget[],
    opening: IHumanBodyFitMeritEvaluation,
  ): Float64Array | undefined => {
    const displacement: Partial<IAutoMovieVector3> = {};
    const all: readonly ("x" | "y" | "z")[] = ["x", "y", "z"];
    function accept(axis: "x" | "y" | "z", amount: number): boolean {
      if (index[axis] === undefined)
        return Math.abs(amount) <=
        HUMAN_BODY_FIT_BAND;
      const earlier: number | undefined = displacement[axis];
      if (earlier !== undefined)
        return Math.abs(earlier - amount) <=
        HUMAN_BODY_FIT_BAND;
      displacement[axis] = amount;
      return true;
    }
    for (const [k, target] of targets.entries()) {
      const error: readonly number[] = opening.misses.goals[k]!;
      const axes: readonly ("x" | "y" | "z")[] = target.axes ?? all;
      if (target.bound !== undefined) return undefined;
      for (
        let j: number = target.on === undefined ? axes.length : 0;
        j < error.length;
        ++j
      )
        if (Math.abs(error[j]!) > HUMAN_BODY_FIT_BAND) return undefined;
      if (target.on !== undefined || axes.length === 0) continue;
      if (target.frame === undefined) {
        for (const [j, axis] of axes.entries())
          if (!accept(axis, -error[j]!)) return undefined;
      } else {
        if (axes.length !== 3 || new Set(axes).size !== 3) return undefined;
        const local: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
        for (const [j, axis] of axes.entries()) local[axis] = -error[j]!;
        const world: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
          target.frame.rotation,
          local,
        );
        for (const axis of all)
          if (!accept(axis, world[axis])) return undefined;
      }
    }
    if (opening.touching.length !== 0)
      for (const i of opening.touching)
        if (!accept("y", -opening.r.heights[i]!)) return undefined;
    let result: Float64Array | undefined;
    for (const axis of all) {
      const offset: number = displacement[axis] ?? 0;
      if (offset === 0) continue;
      result ??= seed.slice();
      result[index[axis]!] = seed[index[axis]!]! + offset;
    }
    return result;
  };
}
