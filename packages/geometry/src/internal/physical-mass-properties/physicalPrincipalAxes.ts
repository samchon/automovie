import type {
  IAutoMoviePrincipalTensorFrame,
  IAutoMovieVector3,
} from "@automovie/interface";

import { atan2Binary64 } from "../binary64/binary64Operations/atan2Binary64";
import { cosBinary64 } from "../binary64/binary64Operations/cosBinary64";
import { sinBinary64 } from "../binary64/binary64Operations/sinBinary64";
import { SolverRefusal } from "../refusal/SolverRefusal";
import { quaternionFromBasis } from "../rotation/rotationOperations";
import { PAIRS } from "./PAIRS";

/**
 * The principal moments and axes of a symmetric 3x3 tensor by Jacobi diagonalization.
 *
 * @param source Three rows of three numbers, symmetric, in any one unit.
 * @returns The ascending principal moments in that unit, and the right-handed rotation
 *   whose columns are their axes.
 * @throws Error when every entry is zero.
 * @throws SolverRefusal when the axes do not settle within the sweeps.
 */
export function physicalPrincipalAxes(
  source: readonly (readonly number[])[],
): IAutoMoviePrincipalTensorFrame {
  // Jacobi's stopping criterion must compare dimensionless entries rather
  // than mixing a fixed unit-one floor with moments measured in kg m².
  let scale: number = Number.NEGATIVE_INFINITY;
  for (const row of source)
    for (const value of row) scale = Math.max(scale, Math.abs(value));
  if (scale <= 0) throw new Error("Invalid aggregate inertia tensor");
  const tensor: number[][] = source.map((row): number[] =>
    row.map((value): number => value / scale),
  );
  const vectors: number[][] = [
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
  ];

  // Symmetric Jacobi diagonalization, fixed pair order and bounded work.
  let settled: boolean = false;
  for (let sweep: number = 0; sweep < 32 && !settled; sweep++) {
    let changed: boolean = false;
    for (const [p, q] of PAIRS) {
      const off: number = tensor[p]![q]!;
      if (
        Math.abs(off) <=
        Number.EPSILON *
          Math.max(Math.abs(tensor[p]![p]!), Math.abs(tensor[q]![q]!))
      )
        continue;
      changed = true;
      const angle: number =
        0.5 * atan2Binary64(2 * off, tensor[q]![q]! - tensor[p]![p]!);
      const c: number = cosBinary64(angle);
      const s: number = sinBinary64(angle);
      const pp: number = tensor[p]![p]!;
      const qq: number = tensor[q]![q]!;
      const cc: number = c * c;
      const ss: number = s * s;
      const coupled: number = 2 * s * c * off;
      tensor[p]![p] = cc * pp - coupled + ss * qq;
      tensor[q]![q] = ss * pp + coupled + cc * qq;
      tensor[p]![q] = 0;
      tensor[q]![p] = 0;
      for (let k: number = 0; k < 3; k++) {
        if (k !== p && k !== q) {
          const kp: number = tensor[k]![p]!;
          const kq: number = tensor[k]![q]!;
          const rotatedP: number = c * kp - s * kq;
          const rotatedQ: number = s * kp + c * kq;
          tensor[k]![p] = rotatedP;
          tensor[p]![k] = rotatedP;
          tensor[k]![q] = rotatedQ;
          tensor[q]![k] = rotatedQ;
        }
        const vp: number = vectors[k]![p]!;
        const vq: number = vectors[k]![q]!;
        vectors[k]![p] = c * vp - s * vq;
        vectors[k]![q] = s * vp + c * vq;
      }
    }
    settled = !changed;
  }
  if (!settled)
    throw new SolverRefusal("exhausted", "principal-axes: sweep budget exhausted");
  // Adjacent strict swaps preserve the original order of equal moments.
  let firstIndex: number = 0;
  let secondIndex: number = 1;
  let thirdIndex: number = 2;
  if (tensor[firstIndex]![firstIndex]! > tensor[secondIndex]![secondIndex]!) {
    const previous: number = firstIndex;
    firstIndex = secondIndex;
    secondIndex = previous;
  }
  if (tensor[secondIndex]![secondIndex]! > tensor[thirdIndex]![thirdIndex]!) {
    const previous: number = secondIndex;
    secondIndex = thirdIndex;
    thirdIndex = previous;
  }
  if (tensor[firstIndex]![firstIndex]! > tensor[secondIndex]![secondIndex]!) {
    const previous: number = firstIndex;
    firstIndex = secondIndex;
    secondIndex = previous;
  }
  const first: IAutoMovieVector3 = {
    x: vectors[0]![firstIndex]!,
    y: vectors[1]![firstIndex]!,
    z: vectors[2]![firstIndex]!,
  };
  const second: IAutoMovieVector3 = {
    x: vectors[0]![secondIndex]!,
    y: vectors[1]![secondIndex]!,
    z: vectors[2]![secondIndex]!,
  };
  const third: IAutoMovieVector3 = {
    x: vectors[0]![thirdIndex]!,
    y: vectors[1]![thirdIndex]!,
    z: vectors[2]![thirdIndex]!,
  };
  const handedness: number =
    (first.y * second.z - first.z * second.y) * third.x +
    (first.z * second.x - first.x * second.z) * third.y +
    (first.x * second.y - first.y * second.x) * third.z;
  if (handedness < 0) {
    third.x *= -1;
    third.y *= -1;
    third.z *= -1;
  }
  return {
    moments: {
      x: tensor[firstIndex]![firstIndex]! * scale,
      y: tensor[secondIndex]![secondIndex]! * scale,
      z: tensor[thirdIndex]![thirdIndex]! * scale,
    },
    rotation: quaternionFromBasis(first, second, third),
  };
}
