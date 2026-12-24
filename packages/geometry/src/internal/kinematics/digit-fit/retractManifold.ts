import type { IAutoMovieQuaternion } from "@automovie/interface";

import { fromAxisAngleVector } from "../../rotation/fromAxisAngleVector";
import { multiply } from "../../rotation/quaternion/multiply";
import { normalize } from "../../rotation/quaternion/normalize";
import type { IManifoldBlock } from "./IManifoldBlock";

/**
 * Apply Ceres-style manifold retraction `Plus(x, delta)` across all configured
 * manifold blocks, mapping a local tangent displacement `delta` onto the
 * ambient parameter vector `x`.
 *
 * `SO(3)` and `SE(3)` rotation blocks use Taylor-exact `fromAxisAngleVector`
 * (`google/GNM@786bc242b0c3`) with quaternion right-multiplication and
 * renormalization so small and large rotation steps stay singularity-free.
 *
 * Source: `ceres-solver/ceres-solver@70d6efc7c7` (BSD-3-Clause),
 * `include/ceres/manifold.h:126-180`.
 */
export function retractManifold(
  x: readonly number[],
  delta: readonly number[],
  manifolds: readonly IManifoldBlock[],
): number[] {
  const out: number[] = x.slice();
  let tOff: number = 0;
  for (let b: number = 0; b < manifolds.length; ++b) {
    const block: IManifoldBlock = manifolds[b]!;
    const aOff: number = block.ambientOffset;
    if (block.type === "euclidean") {
      for (let k: number = 0; k < block.size; ++k)
        out[aOff + k] = x[aOff + k]! + delta[tOff + k]!;
      tOff += block.size;
    } else if (block.type === "so3") {
      retractSo3(
        x,
        aOff,
        delta[tOff]!,
        delta[tOff + 1]!,
        delta[tOff + 2]!,
        out,
      );
      tOff += 3;
    } else if (block.type === "se3") {
      out[aOff] = x[aOff]! + delta[tOff]!;
      out[aOff + 1] = x[aOff + 1]! + delta[tOff + 1]!;
      out[aOff + 2] = x[aOff + 2]! + delta[tOff + 2]!;
      retractSo3(
        x,
        aOff + 3,
        delta[tOff + 3]!,
        delta[tOff + 4]!,
        delta[tOff + 5]!,
        out,
      );
      tOff += 6;
    } else {
      const xSlice: number[] = x.slice(aOff, aOff + block.ambientSize);
      const dSlice: number[] = delta.slice(tOff, tOff + block.tangentSize);
      const next: number[] = block.plus(xSlice, dSlice);
      for (let k: number = 0; k < block.ambientSize; ++k)
        out[aOff + k] = next[k]!;
      tOff += block.tangentSize;
    }
  }
  return out;
}

function retractSo3(
  x: readonly number[],
  aOff: number,
  dx: number,
  dy: number,
  dz: number,
  out: number[],
): void {
  const q: IAutoMovieQuaternion = {
    x: x[aOff]!,
    y: x[aOff + 1]!,
    z: x[aOff + 2]!,
    w: x[aOff + 3]!,
  };
  const dq: IAutoMovieQuaternion = fromAxisAngleVector({ x: dx, y: dy, z: dz });
  const next: IAutoMovieQuaternion = normalize(multiply(q, dq));
  out[aOff] = next.x;
  out[aOff + 1] = next.y;
  out[aOff + 2] = next.z;
  out[aOff + 3] = next.w;
}
