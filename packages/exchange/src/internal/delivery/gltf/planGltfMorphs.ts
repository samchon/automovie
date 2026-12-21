import type {
  IAutoMovieExportError,
  IAutoMovieExportObservation,
  IAutoMovieMeshMorphTarget,
} from "@automovie/interface";

import { exportError } from "../admission/exportError";
import type { IGltfBuffer } from "./IGltfBuffer";
import type { IGltfMorphPlan } from "./IGltfMorphPlan";
import type { IGltfSparseIndices } from "./IGltfSparseIndices";
import type { IGltfStream } from "./IGltfStream";

/**
 * Preserve the realized mesh's vertex order, including both sides of a seam.
 * Sparse indices address that same order. Reuse one index view for position
 * and normal replacements. A missing semantic needs an explicit zero stream
 * when a sibling supplies it, since some readers substitute base attributes.
 */
export function planGltfMorphs(
  buffer: IGltfBuffer,
  targets: readonly IAutoMovieMeshMorphTarget[],
  count: number,
  path: string,
): IGltfMorphPlan | IAutoMovieExportError {
  const result: IGltfMorphPlan = { attributes: [], evidence: [] };
  const names: Set<string> = new Set();
  const normals: boolean = targets.some(
    (target: IAutoMovieMeshMorphTarget): boolean => target.normals !== null,
  );
  let zero: number | undefined;
  for (const target of targets) {
    const indices: IAutoMovieMeshMorphTarget["indices"] = target.indices;
    const size: number = indices?.length ?? count;
    if (!target.name || names.has(target.name) || target.positions.length !== 3 * size ||
      (target.normals && target.normals.length !== 3 * size))
      return invalid(target.name);
    names.add(target.name);
    let sparse: IGltfSparseIndices | undefined;
    if (indices && size > 0) {
      let previous: number = -1;
      if (
        indices instanceof Uint32Array ||
        indices instanceof Uint16Array ||
        indices instanceof Uint8Array
      ) {
        for (let k: number = 0; k < size; ++k) {
          const vertex: number = indices[k]!;
          if (vertex <= previous || vertex >= count)
            return invalid(target.name);
          previous = vertex;
        }
      } else {
        for (let k: number = 0; k < size; ++k) {
          const vertex: number = indices[k]!;
          if (!Number.isInteger(vertex) || vertex <= previous || vertex >= count)
            return invalid(target.name);
          previous = vertex;
        }
      }
      const componentType: 5121 | 5123 | 5125 = previous <= 255
        ? 5121
        : previous <= 65535
          ? 5123
          : 5125;
      const bufferView: number = append(indices, componentType, false);
      if (bufferView < 0) return capacity();
      sparse = { bufferView, componentType };
    }
    const attributes: Record<string, number> = {};
    const evidence: IAutoMovieExportObservation[] = [];
    for (const semantic of ["POSITION", "NORMAL"] as const) {
      const position: boolean = semantic === "POSITION";
      if (!position && !normals) continue;
      const values: IAutoMovieMeshMorphTarget["normals"] = position
        ? target.positions
        : target.normals;
      let maximum: number = 0;
      let witness: number = 0;
      if (!values || !size) {
        if (zero === undefined) {
          if (count > (buffer.limit - buffer.length) / 12) return capacity();
          const bufferView: number = append(
            new Float32Array(count * 3),
            5126,
            true,
          );
          if (bufferView < 0) return capacity();
          zero = buffer.accessors.length;
          buffer.accessors.push({
            bufferView,
            count,
            componentType: 5126,
            type: "VEC3",
            min: [0, 0, 0],
            max: [0, 0, 0],
          });
        }
        attributes[semantic] = zero;
      } else {
        const min: number[] = size < count
          ? [0, 0, 0]
          : [Infinity, Infinity, Infinity];
        const max: number[] = size < count
          ? [0, 0, 0]
          : [-Infinity, -Infinity, -Infinity];
        if (position) {
          let minX: number = min[0]!;
          let minY: number = min[1]!;
          let minZ: number = min[2]!;
          let maxX: number = max[0]!;
          let maxY: number = max[1]!;
          let maxZ: number = max[2]!;
          if (values instanceof Float32Array) {
            for (let i: number = 0; i < size; ++i) {
              const o: number = 3 * i;
              const ex: number = values[o]!;
              const ey: number = values[o + 1]!;
              const ez: number = values[o + 2]!;
              // Detect binary32 overflow of the morph delta component.
              if (
                Math.abs(ex) === Infinity ||
                Math.abs(ey) === Infinity ||
                Math.abs(ez) === Infinity
              )
                return invalid(target.name);
              if (ex < minX) minX = ex;
              if (ex > maxX) maxX = ex;
              if (ey < minY) minY = ey;
              if (ey > maxY) maxY = ey;
              if (ez < minZ) minZ = ez;
              if (ez > maxZ) maxZ = ez;
            }
          } else {
            for (let i: number = 0; i < size; ++i) {
              const o: number = 3 * i;
              const vx: number = values[o]!;
              const vy: number = values[o + 1]!;
              const vz: number = values[o + 2]!;
              const ex: number = Math.fround(vx);
              const ey: number = Math.fround(vy);
              const ez: number = Math.fround(vz);
              // Detect binary32 conversion overflow of the morph delta component.
              if (
                Math.abs(ex) === Infinity ||
                Math.abs(ey) === Infinity ||
                Math.abs(ez) === Infinity
              )
                return invalid(target.name);
              if (ex < minX) minX = ex;
              if (ex > maxX) maxX = ex;
              if (ey < minY) minY = ey;
              if (ey > maxY) maxY = ey;
              if (ez < minZ) minZ = ez;
              if (ez > maxZ) maxZ = ez;
              const rx: number = vx - ex;
              const ry: number = vy - ey;
              const rz: number = vz - ez;
              const squared: number = rx * rx + ry * ry + rz * rz;
              if (squared > maximum) {
                maximum = squared;
                witness = indices?.[i] ?? i;
              }
            }
          }
          min[0] = minX;
          min[1] = minY;
          min[2] = minZ;
          max[0] = maxX;
          max[1] = maxY;
          max[2] = maxZ;
        } else if (values instanceof Float32Array) {
          for (let i: number = 0; i < size * 3; ++i) {
            if (Math.abs(values[i]!) === Infinity)
              return invalid(target.name);
          }
        } else {
          for (let i: number = 0; i < size; ++i) {
            const o: number = 3 * i;
            const vx: number = values[o]!;
            const vy: number = values[o + 1]!;
            const vz: number = values[o + 2]!;
            const ex: number = Math.fround(vx);
            const ey: number = Math.fround(vy);
            const ez: number = Math.fround(vz);
            // Detect binary32 conversion overflow of the morph delta component.
            if (
              Math.abs(ex) === Infinity ||
              Math.abs(ey) === Infinity ||
              Math.abs(ez) === Infinity
            )
              return invalid(target.name);
            const rx: number = vx - ex;
            const ry: number = vy - ey;
            const rz: number = vz - ez;
            const squared: number = Math.max(rx * rx, ry * ry, rz * rz);
            if (squared > maximum) {
              maximum = squared;
              witness = indices?.[i] ?? i;
            }
          }
        }
        maximum = Math.sqrt(maximum);
        const bufferView: number = append(values, 5126, !sparse);
        if (bufferView < 0) return capacity();
        attributes[semantic] = buffer.accessors.length;
        buffer.accessors.push({
          count,
          componentType: 5126,
          type: "VEC3",
          ...(position ? { min, max } : {}),
          ...(sparse ? { sparse: { count: size, indices: sparse, values: { bufferView } } } : { bufferView }),
        });
      }
      evidence.push({
        type: "measured",
        metric: position ? "position-m" : "normal-component",
        maximum,
        bound: maximum,
        witness: ["local-unit-delta", semantic, "vertex", String(witness)],
      });
    }
    result.attributes.push(attributes);
    result.evidence.push(evidence);
  }
  return result;

  function append(
    values: ArrayLike<number>,
    component: IGltfStream["component"],
    vertex: boolean,
  ): number {
    const offset: number = Math.ceil(buffer.length / 4) * 4;
    const byteLength: number = values.length *
      (component === 5121 ? 1 : component === 5123 ? 2 : 4);
    if (byteLength > buffer.limit - offset) return -1;
    buffer.streams.push({ offset, component, values });
    buffer.views.push({
      buffer: 0,
      byteOffset: offset,
      byteLength,
      target: vertex ? 34962 : undefined,
    });
    buffer.length = offset + byteLength;
    return buffer.views.length - 1;
  }

  function invalid(name: string): IAutoMovieExportError {
    return exportError(
      "binding",
      path,
      name,
      "Unique targets with ordered support and finite deltas",
      "A target cannot address the delivered vertices.",
      "Capture the target with its matching topology.",
    );
  }

  function capacity(): IAutoMovieExportError {
    return exportError(
      "capacity",
      path,
      count,
      "All edited target streams within budget",
      "Morph payload exceeds capacity.",
      "Provide sufficient space for all target deltas.",
    );
  }
}
