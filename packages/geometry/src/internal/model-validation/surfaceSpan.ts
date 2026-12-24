import type { IAutoMovieModelPart } from "@automovie/interface";

import type { ISurfaceSpan } from "./ISurfaceSpan";

/**
 * Fold resident mesh UV pairs into positive U/V bounding spans.
 *
 * UV coordinates are measured directly rather than inferred from world
 * dimensions.
 *
 * Primitive/missing/degenerate UVs return null, and trailing
 * unmatched scalars are left to mesh admission.
 *
 * Output spans are coordinate units, not geometric metres by themselves.
 *
 * V UV scalars cost O(V) arithmetic and constant min/max state.
 *
 * The coordinator computes one span per part for all its bindings.
 *
 * Only two scalars return; UV buffers remain borrowed.
 */
export function surfaceSpan(part: IAutoMovieModelPart): ISurfaceSpan | null {
  if (part.geometry.type !== "mesh") return null;
  const uvs: ArrayLike<number> | null = part.geometry.mesh.uvs;
  if (uvs === null || uvs.length < 2) return null;
  let minU: number = Infinity;
  let maxU: number = -Infinity;
  let minV: number = Infinity;
  let maxV: number = -Infinity;
  for (let i: number = 0; i + 1 < uvs.length; i += 2) {
    const u: number = uvs[i]!;
    const v: number = uvs[i + 1]!;
    minU = Math.min(minU, u);
    maxU = Math.max(maxU, u);
    minV = Math.min(minV, v);
    maxV = Math.max(maxV, v);
  }
  const u: number = maxU - minU;
  const v: number = maxV - minV;
  return u > 0 && v > 0 ? { u, v } : null;
}
