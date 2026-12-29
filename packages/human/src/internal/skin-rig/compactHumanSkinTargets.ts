import type { IAutoMovieMeshMorphTarget } from "@automovie/interface";

import { skinShapeSteps } from "./archive/skinShapeSteps";
import { packVertexIndices } from "./packVertexIndices";

/**
 * Convert morph targets in place to the compact typed buffers stored by
 * prepared skin archives.
 *
 * Position deltas snap to steps of `2^-20` m, which moves a vertex by at most
 * 0.83 µm and lets the archive store whole steps. Normal deltas in `[-2, 2]` snap to
 * signed 16-bit steps (`2 / 32767`) with negative zero canonicalized to `+0`,
 * and sparse vertex indices pack into `Uint32Array`. Repeated compaction is
 * idempotent.
 */
export function compactHumanSkinTargets(
  targets: readonly IAutoMovieMeshMorphTarget[] | undefined,
): void {
  if (targets === undefined) return;
  for (const target of targets) {
    target.positions = compactMorphPositions(target.positions);
    if (target.normals !== null)
      target.normals = compactMorphNormals(target.normals);
    if (target.indices !== undefined && target.indices !== null)
      target.indices = packVertexIndices(target.indices);
  }
}

/** Snap morph position deltas to whole steps, with negative zero as `+0`. */
function compactMorphPositions(positions: ArrayLike<number>): Float32Array {
  const steps: number = skinShapeSteps("positions");
  const out: Float32Array = new Float32Array(positions.length);
  for (let i: number = 0; i < out.length; ++i) {
    const whole: number = Math.round(positions[i]! * steps);
    if (whole !== 0) out[i] = whole / steps;
  }
  return out;
}

/** Quantize morph normal deltas in `[-2, 2]` to `I16` steps (`2 / 32767`). */
function compactMorphNormals(
  normals: number[] | Float32Array,
): Float32Array {
  const len: number = normals.length;
  const out: Float32Array = new Float32Array(len);
  for (let i: number = 0; i < len; ++i) {
    const v: number = normals[i]!;
    if (v === 0) continue;
    if (Math.abs(v) > 2 && Math.abs(Math.fround(v)) > 2) {
      // Reuse the destination for the binary32 fallback and erase -0.
      for (let j = 0; j < len; ++j) out[j] = Math.fround(normals[j]!) + 0;
      return out;
    }
    const q: number = Math.max(
      -32767,
      Math.min(32767, Math.round(v * 16383.5)),
    );
    // Math.round can return -0, which has no distinct I16 representation.
    out[i] = q === 0 ? 0 : q / 16383.5;
  }
  return out;
}
