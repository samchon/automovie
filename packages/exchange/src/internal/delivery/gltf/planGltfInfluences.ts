import type {
  IAutoMovieExportError,
  IAutoMovieMeshPartSkin,
  IAutoMovieMeshSkin,
} from "@automovie/interface";

import { WEIGHT_STEPS } from "../../gltf/skin/WEIGHT_STEPS";
import { exportError } from "../admission/exportError";
import type { IGltfBuffer } from "./IGltfBuffer";
import type { IGltfInfluencePlan } from "./IGltfInfluencePlan";

/**
 * Pack joint and weight banks, normalizing over all retained slots together.
 * The source may have any number of slots, and the file gets as many banks of four
 * as its fullest vertex needs. Merge repeated joint indices before choosing the
 * largest. A stable
 * descending selection maximizes retained mass and preserves ties in source
 * order. Report the largest change of any joint's coefficient, including
 * dropped joints. This bound concerns coefficients, never spatial error.
 *
 * A sum that misses one by more than storage explains is told and brought to one.
 * `WEIGHT_STEPS` gives the allowance of each weight. An influence that names no joint
 * or has a negative weight counts for nothing, and a vertex without any other one
 * follows the first joint of the palette.
 *
 * @param tell Receives the first vertex whose influences are not complete.
 * @see https://registry.khronos.org/glTF/specs/2.0/glTF-2.0.html#skinned-mesh-attributes
 */
export function planGltfInfluences(
  buffer: IGltfBuffer,
  attributes: Record<string, number>,
  skin: IAutoMovieMeshSkin | IAutoMovieMeshPartSkin,
  vertices: number,
  limit: number,
  path: string,
  tell: (error: IAutoMovieExportError) => void,
): IGltfInfluencePlan | IAutoMovieExportError {
  const width: number = skin.boneIndices.length / vertices;
  const declared: number | undefined =
    "influences" in skin ? skin.influences : undefined;
  const palette: number = skin.joints.length;
  if (!Number.isSafeInteger(vertices) || vertices <= 0 ||
    !Number.isInteger(width) || width < 1 || !Number.isInteger(limit) || limit < 1 ||
    (declared !== undefined &&
      declared !== width) || palette < 1 || palette > 65536 ||
    skin.weights.length !== width * vertices)
    return invalid(0, "The source skin has no complete palette and one row per vertex. The surface is written without it.");
  let told: boolean = false;
  const banks: number = Math.ceil(Math.min(width, limit) / 4);
  const bytes: number = palette <= 256 ? 1 : 2;
  const offset: number = 4 * Math.ceil(buffer.length / 4);
  if (!fits(1)) return capacity();
  const indices: (Uint8Array | Uint16Array)[] = [];
  const weights: Float32Array[] = [];
  for (let bank: number = 0; bank < banks; ++bank) {
    indices.push(
      bytes === 1 ? new Uint8Array(vertices * 4) : new Uint16Array(vertices * 4),
    );
    weights.push(new Float32Array(vertices * 4));
  }
  const boneIndices: ArrayLike<number> = skin.boneIndices;
  const skinWeights: ArrayLike<number> = skin.weights;
  const unsignedIndices: boolean =
    boneIndices instanceof Uint16Array ||
    boneIndices instanceof Uint8Array ||
    boneIndices instanceof Uint32Array;
  const indices0: Uint8Array | Uint16Array = indices[0]!;
  const weights0: Float32Array = weights[0]!;
  const step: number = WEIGHT_STEPS.get(5126)!;
  let fullest: number = 1;
  const joints: Uint16Array = new Uint16Array(width);
  const values: Float64Array = new Float64Array(width);
  let maximum: number = 0;
  let witness: number = 0;
  let joint: number = 0;
  let discarded: number = 0;
  let discardedVertex: number = 0;
  for (let vertex: number = 0; vertex < vertices; ++vertex) {
    const base: number = vertex * width;
    let used: number = 0;
    let stored: number = 0;
    let total: number = 0;
    for (let slot: number = 0; slot < width; ++slot) {
      const index: number = base + slot;
      const id: number = boneIndices[index]!;
      const value: number = skinWeights[index]!;
      // A weight above one shows in the sum.
      const validWeight: boolean = value >= 0;
      if (
        (unsignedIndices ? id >= palette : !Number.isInteger(id) || id < 0 || id >= palette) ||
        !validWeight
      ) {
        incomplete(vertex);
        continue;
      }
      if (value === 0) continue;
      total += value;
      ++stored;
      let i: number = 0;
      while (i < used && joints[i] !== id) ++i;
      if (i === used) {
        joints[used] = id;
        values[used++] = value;
      } else values[i] = values[i]! + value;
    }
    // The admission of a skin gives each nonzero weight the same allowance.
    const complete: boolean = Math.abs(total - 1) <= stored * step;
    if (!complete) incomplete(vertex);
    const outBase: number = vertex * 4;
    if (used === 0) {
      weights0[outBase] = 1;
      if (maximum < 1) {
        maximum = 1;
        witness = vertex;
        joint = 0;
      }
      continue;
    }
    if (used === 1) {
      const id: number = joints[0]!;
      indices0[outBase] = id;
      weights0[outBase] = 1;
      const delta: number = Math.abs(1 - values[0]!);
      if (delta > maximum) {
        maximum = delta;
        witness = vertex;
        joint = id;
      }
      continue;
    }
    fullest = Math.max(fullest, Math.min(used, limit));
    if (used > limit) {
      for (let i: number = 1; i < used; ++i) {
        const id: number = joints[i]!;
        const value: number = values[i]!;
        let j: number = i;
        while (j > 0 && values[j - 1]! < value) {
          joints[j] = joints[j - 1]!;
          values[j] = values[j - 1]!;
          --j;
        }
        joints[j] = id;
        values[j] = value;
      }
      total = 0;
      for (let i: number = 0; i < limit; ++i) total += values[i]!;
    }
    let lost: number = 0;
    for (let i: number = 0; i < used; ++i) {
      const value: number = values[i]!;
      const encoded: number = i < limit ? Math.fround(value / total) : 0;
      if (encoded > 0) {
        const target: number = outBase + (i & 3);
        indices[i >> 2]![target] = joints[i]!;
        weights[i >> 2]![target] = encoded;
      } else lost += value;
      const delta: number = Math.abs(encoded - value);
      if (delta > maximum) {
        maximum = delta;
        witness = vertex;
        joint = joints[i]!;
      }
    }
    if (lost > discarded) {
      discarded = lost;
      discardedVertex = vertex;
    }
  }
  const written: number = Math.ceil(fullest / 4);
  if (!fits(written)) return capacity();
  indices.length = written;
  weights.length = written;
  buffer.length = offset;
  for (let bank: number = 0; bank < written; ++bank) {
    append("JOINTS_" + bank, indices[bank]!, bytes === 1 ? 5121 : 5123);
    append("WEIGHTS_" + bank, weights[bank]!, 5126);
  }
  return {
    indices,
    weights,
    coefficient: {
      type: "measured",
      metric: "weight",
      maximum,
      bound: maximum,
      witness: ["vertex", String(witness), "joint", String(joint)],
    },
    discarded: {
      type: "measured",
      metric: "discarded-weight",
      maximum: discarded,
      bound: discarded,
      witness: ["vertex", String(discardedVertex)],
    },
  };

  function append(
    semantic: string,
    data: Uint8Array | Uint16Array | Float32Array,
    component: 5121 | 5123 | 5126,
  ): void {
    attributes[semantic] = buffer.accessors.length;
    buffer.accessors.push({
      bufferView: buffer.views.length,
      componentType: component,
      count: vertices,
      type: "VEC4",
    });
    buffer.views.push({
      buffer: 0,
      byteOffset: buffer.length,
      byteLength: data.byteLength,
      target: 34962,
    });
    buffer.streams.push({ offset: buffer.length, component, values: data });
    buffer.length += data.byteLength;
  }

  function fits(count: number): boolean {
    return vertices <= (buffer.limit - offset) / (count * 4 * (bytes + 4));
  }

  function capacity(): IAutoMovieExportError {
    return exportError(
      "capacity",
      path,
      vertices,
      "Influences within the binary budget",
      "The skin exceeds the available space.",
      "Reduce the selection or increase the byte budget.",
    );
  }

  function incomplete(vertex: number): void {
    if (told) return;
    told = true;
    tell(
      invalid(
        vertex,
        "The influences of a vertex are not complete. Those that name a joint are brought to a sum of one.",
      ),
    );
  }

  function invalid(vertex: number, reason: string): IAutoMovieExportError {
    return exportError(
      "binding",
      path,
      vertex,
      "Complete normalized, palette-indexed influences",
      reason,
      "Repair its palette and weights.",
    );
  }
}
