import type { IAutoMovieQuaternion } from "@automovie/interface";

import { inverse } from "../../rotation/quaternion/inverse";
import { multiply } from "../../rotation/quaternion/multiply";
import { normalize } from "../../rotation/quaternion/normalize";
import type { IManifoldBlock } from "./IManifoldBlock";

const SMALL_VECTOR_NORM: number = 1e-8;

function differenceSo3(
  y: readonly number[],
  x: readonly number[],
  aOff: number,
  out: number[],
  tOff: number,
): void {
  const qx: IAutoMovieQuaternion = normalize({
    x: x[aOff]!,
    y: x[aOff + 1]!,
    z: x[aOff + 2]!,
    w: x[aOff + 3]!,
  });
  const qy: IAutoMovieQuaternion = normalize({
    x: y[aOff]!,
    y: y[aOff + 1]!,
    z: y[aOff + 2]!,
    w: y[aOff + 3]!,
  });
  let rel: IAutoMovieQuaternion = multiply(inverse(qx), qy);
  if (rel.w < 0)
    rel = { x: -rel.x, y: -rel.y, z: -rel.z, w: -rel.w };
  const vNorm: number = Math.hypot(rel.x, rel.y, rel.z);
  if (vNorm === 0) {
    out[tOff] = 0;
    out[tOff + 1] = 0;
    out[tOff + 2] = 0;
    return;
  }
  const factor: number =
    vNorm <= SMALL_VECTOR_NORM && rel.w > 0
      ? (2 / rel.w) * (1 - (vNorm * vNorm) / (3 * rel.w * rel.w))
      : (2 * Math.atan2(vNorm, rel.w)) / vNorm;
  out[tOff] = factor * rel.x;
  out[tOff + 1] = factor * rel.y;
  out[tOff + 2] = factor * rel.z;
}

/**
 * Apply Ceres-style inverse manifold retraction `Minus(y, x)` across all
 * configured manifold blocks, returning the local tangent displacement from
 * `x` to `y`.
 *
 * Source: `ceres-solver/ceres-solver@70d6efc7c7` (BSD-3-Clause),
 * `include/ceres/manifold.h:126-200`.
 */
export function differenceManifold(
  y: readonly number[],
  x: readonly number[],
  manifolds: readonly IManifoldBlock[],
  tangentSize: number,
): number[] {
  const out: number[] = new Array<number>(tangentSize);
  let tOff: number = 0;
  for (let b: number = 0; b < manifolds.length; ++b) {
    const block: IManifoldBlock = manifolds[b]!;
    const aOff: number = block.ambientOffset;
    if (block.type === "euclidean") {
      for (let k: number = 0; k < block.size; ++k)
        out[tOff + k] = y[aOff + k]! - x[aOff + k]!;
      tOff += block.size;
    } else if (block.type === "so3") {
      differenceSo3(y, x, aOff, out, tOff);
      tOff += 3;
    } else if (block.type === "se3") {
      out[tOff] = y[aOff]! - x[aOff]!;
      out[tOff + 1] = y[aOff + 1]! - x[aOff + 1]!;
      out[tOff + 2] = y[aOff + 2]! - x[aOff + 2]!;
      differenceSo3(y, x, aOff + 3, out, tOff + 3);
      tOff += 6;
    } else if (block.minus !== undefined) {
      const ySlice: number[] = y.slice(aOff, aOff + block.ambientSize);
      const xSlice: number[] = x.slice(aOff, aOff + block.ambientSize);
      const diff: number[] = block.minus(ySlice, xSlice);
      for (let k: number = 0; k < block.tangentSize; ++k)
        out[tOff + k] = diff[k]!;
      tOff += block.tangentSize;
    } else {
      for (let k: number = 0; k < block.tangentSize; ++k)
        out[tOff + k] = y[aOff + k]! - x[aOff + k]!;
      tOff += block.tangentSize;
    }
  }
  return out;
}
