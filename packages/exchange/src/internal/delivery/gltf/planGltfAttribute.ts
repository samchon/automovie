import type {
  IAutoMovieExportError,
  IAutoMovieExportObservation,
} from "@automovie/interface";

import { exportError } from "../admission/exportError";
import type { IGltfAccessor } from "./IGltfAccessor";
import type { IGltfBuffer } from "./IGltfBuffer";

/**
 * Validate an entire triangle stream before reserving its view.
 *
 * The largest index at every unsigned width is reserved for primitive
 * restart. A source index of 65535 therefore needs an unsigned int. Check
 * float32 conversion before recording POSITION bounds, including underflow.
 *
 * @see https://registry.khronos.org/glTF/specs/2.0/glTF-2.0.html#geometry
 */
export function planGltfAttribute(
  buffer: IGltfBuffer,
  semantic: "POSITION" | "NORMAL" | "TANGENT" | "TEXCOORD_0" | "COLOR_0" | "indices",
  values: ArrayLike<number>,
  vertices: number,
  path: string,
  evidence?: IAutoMovieExportObservation[],
  original: ArrayLike<number> = values,
): number | IAutoMovieExportError {
  const indices: boolean = semantic === "indices";
  const position: boolean = semantic === "POSITION";
  const width: number = indices
    ? 1
    : semantic === "TEXCOORD_0"
      ? 2
      : semantic === "TANGENT"
        ? 4
        : 3;
  const count: number = values.length / width;
  if (!Number.isSafeInteger(vertices) || vertices <= 0
    || !Number.isSafeInteger(values.length) || values.length <= 0
    || (indices ? count % 3 !== 0 : count !== vertices))
    return exportError("binding", path, values.length, "Complete triangle attributes",
      "The stream has no elements or its width disagrees with the mesh.",
      "Supply one complete attribute per vertex and three indices per face.");
  const offset: number = 4 * Math.ceil(buffer.length / 4);
  const remaining: number = buffer.limit - offset;
  if (values.length > remaining / (indices ? 1 : 4)) return capacity();
  // Surface frames and the writer must see the same rounded positions and UVs.
  const packed: Float32Array | undefined = position ||
    (semantic === "TEXCOORD_0" && !(values instanceof Float32Array))
    ? new Float32Array(values.length)
    : undefined;
  const min: number[] = [Infinity, Infinity, Infinity];
  const max: number[] = [-Infinity, -Infinity, -Infinity];
  let largest: number = 0;
  let maximum: number = 0;
  let witness: number = 0;
  let exactPositions: boolean = position;
  const total: number = values.length;
  if (indices) {
    if (
      values instanceof Uint16Array ||
      values instanceof Uint32Array ||
      values instanceof Uint8Array
    ) {
      for (let i: number = 0; i < total; ++i) {
        const value: number = values[i]!;
        if (value >= vertices || value >= 0xffffffff)
          return exportError("binding", path, i, "An addressable vertex index",
            "An index falls outside the vertex stream or uses the restart code.",
            "Remap the triangle to a valid vertex or split the primitive.");
        if (value > largest) largest = value;
      }
    } else {
      for (let i: number = 0; i < total; ++i) {
        const value: number = values[i]!;
        if (
          !Number.isInteger(value) ||
          value < 0 ||
          value >= vertices ||
          value >= 0xffffffff
        )
          return exportError("binding", path, i, "An addressable vertex index",
            "An index falls outside the vertex stream or uses the restart code.",
            "Remap the triangle to a valid vertex or split the primitive.");
        if (value > largest) largest = value;
      }
    }
  } else if (position) {
    let minX: number = Infinity;
    let minY: number = Infinity;
    let minZ: number = Infinity;
    let maxX: number = -Infinity;
    let maxY: number = -Infinity;
    let maxZ: number = -Infinity;
    const out: Float32Array = packed!;
    if (values instanceof Float32Array) {
      out.set(values);
      for (let i: number = 0; i < total; i += 3) {
        const ex: number = values[i]!;
        // Detect binary32 conversion overflow before publishing a glTF FLOAT component.
        if (Math.abs(ex) < Infinity) {
          if (ex < minX) minX = ex;
          if (ex > maxX) maxX = ex;
        } else return nonRepresentableFloat(i);

        const ey: number = values[i + 1]!;
        if (Math.abs(ey) < Infinity) {
          if (ey < minY) minY = ey;
          if (ey > maxY) maxY = ey;
        } else return nonRepresentableFloat(i + 1);

        const ez: number = values[i + 2]!;
        if (Math.abs(ez) < Infinity) {
          if (ez < minZ) minZ = ez;
          if (ez > maxZ) maxZ = ez;
        } else return nonRepresentableFloat(i + 2);
      }
    } else {
      for (let i: number = 0; i < total; i += 3) {
        const vx: number = values[i]!;
        const ex: number = Math.fround(vx);
        // Detect binary32 conversion overflow before publishing a glTF FLOAT component.
        if (Math.abs(ex) < Infinity) {
          out[i] = ex;
          if (ex !== vx) exactPositions = false;
          if (ex < minX) minX = ex;
          if (ex > maxX) maxX = ex;
        } else return nonRepresentableFloat(i);

        const vy: number = values[i + 1]!;
        const ey: number = Math.fround(vy);
        if (Math.abs(ey) < Infinity) {
          out[i + 1] = ey;
          if (ey !== vy) exactPositions = false;
          if (ey < minY) minY = ey;
          if (ey > maxY) maxY = ey;
        } else return nonRepresentableFloat(i + 1);

        const vz: number = values[i + 2]!;
        const ez: number = Math.fround(vz);
        if (Math.abs(ez) < Infinity) {
          out[i + 2] = ez;
          if (ez !== vz) exactPositions = false;
          if (ez < minZ) minZ = ez;
          if (ez > maxZ) maxZ = ez;
        } else return nonRepresentableFloat(i + 2);
      }
    }
    min[0] = minX;
    min[1] = minY;
    min[2] = minZ;
    max[0] = maxX;
    max[1] = maxY;
    max[2] = maxZ;
  } else if (semantic === "NORMAL") {
    const hasOriginal: boolean = original !== values;
    const unitLimit: number = 1 / (1 << 23);
    const innerLowSq: number = (1 - unitLimit * 0.99) * (1 - unitLimit * 0.99);
    const innerHighSq: number = (1 + unitLimit * 0.99) * (1 + unitLimit * 0.99);
    if (values instanceof Float32Array && !hasOriginal) {
      for (let i: number = 0; i < total; i += 3) {
        const ex: number = values[i]!;
        const ey: number = values[i + 1]!;
        const ez: number = values[i + 2]!;
        // Detect binary32 overflow before publishing a glTF FLOAT component.
        if (Math.abs(ex) === Infinity) return nonRepresentableFloat(i);
        if (Math.abs(ey) === Infinity) return nonRepresentableFloat(i + 1);
        if (Math.abs(ez) === Infinity) return nonRepresentableFloat(i + 2);
        const sq: number = ex * ex + ey * ey + ez * ez;
        if (
          (sq < innerLowSq || sq > innerHighSq) &&
          Math.abs(Math.sqrt(sq) - 1) > unitLimit
        )
          return exportError("binding", path, i + 2, "A unit normal",
            "The normal has no portable unit direction.", "Supply normalized vertex normals.");
      }
    } else {
      for (let i: number = 0; i < total; i += 3) {
        const vx: number = values[i]!;
        const ex: number = Math.fround(vx);
        // Detect binary32 conversion overflow before publishing a glTF FLOAT component.
        if (Math.abs(ex) < Infinity) {
          const dx: number = Math.abs((hasOriginal ? original[i]! : vx) - ex);
          if (dx > maximum) {
            maximum = dx;
            witness = i;
          }
        } else return nonRepresentableFloat(i);

        const vy: number = values[i + 1]!;
        const ey: number = Math.fround(vy);
        if (Math.abs(ey) < Infinity) {
          const dy: number = Math.abs((hasOriginal ? original[i + 1]! : vy) - ey);
          if (dy > maximum) {
            maximum = dy;
            witness = i + 1;
          }
        } else return nonRepresentableFloat(i + 1);

        const vz: number = values[i + 2]!;
        const ez: number = Math.fround(vz);
        if (Math.abs(ez) < Infinity) {
          // A rounded unit vector has relative norm error at most the
          // binary32 unit roundoff. Allow a second roundoff for the input.
          const sq: number = ex * ex + ey * ey + ez * ez;
          if (
            (sq < innerLowSq || sq > innerHighSq) &&
            Math.abs(Math.sqrt(sq) - 1) > unitLimit
          )
            return exportError("binding", path, i + 2, "A unit normal",
              "The normal has no portable unit direction.", "Supply normalized vertex normals.");
          const dz: number = Math.abs((hasOriginal ? original[i + 2]! : vz) - ez);
          if (dz > maximum) {
            maximum = dz;
            witness = i + 2;
          }
        } else return nonRepresentableFloat(i + 2);
      }
    }
  } else {
    const isColor: boolean = semantic === "COLOR_0";
    const hasOriginal: boolean = original !== values;
    for (let i: number = 0; i < total; ++i) {
      const value: number = values[i]!;
      const encoded: number = Math.fround(value);
      // Detect binary32 conversion overflow before publishing a glTF FLOAT component.
      if (Math.abs(encoded) < Infinity) {
        if (packed !== undefined) packed[i] = encoded;
        if (isColor && (value < 0 || value > 1))
          return exportError("binding", path, i, "Linear color in the unit interval",
            "The color is outside the glTF range.", "Correct the vertex color.");
        const delta: number = Math.abs((hasOriginal ? original[i]! : value) - encoded);
        if (delta > maximum) {
          maximum = delta;
          witness = i;
        }
      } else return nonRepresentableFloat(i);
    }
  }
  const componentType: IGltfAccessor["componentType"] = !indices
    ? 5126
    : largest < 255
      ? 5121
      : largest < 65535
        ? 5123
        : 5125;
  const bytes: number = componentType === 5121
    ? 1
    : componentType === 5123
      ? 2
      : 4;
  if (values.length > remaining / bytes) return capacity();
  const byteLength: number = values.length * bytes;
  const accessor: number = buffer.accessors.length;
  buffer.accessors.push({
    bufferView: buffer.views.length,
    componentType,
    count,
    type: indices
      ? "SCALAR"
      : width === 2
        ? "VEC2"
        : width === 3
          ? "VEC3"
          : "VEC4",
    ...(position ? { min, max } : {}),
  });
  buffer.views.push({
    buffer: 0,
    byteOffset: offset,
    byteLength,
    target: indices ? 34963 : 34962,
  });
  buffer.streams.push({
    offset,
    component: componentType,
    values: packed ?? values,
    exactPositions,
  });
  buffer.length = offset + byteLength;
  if (!position && !indices && semantic !== "TANGENT")
    evidence?.push({
      type: "measured",
      metric: semantic === "COLOR_0" ? "linear-rgb" : semantic === "NORMAL" ? "normal-component" : "uv-component",
      maximum, bound: maximum, witness: [semantic, "component", String(witness)],
    });
  return accessor;

  function nonRepresentableFloat(index: number): IAutoMovieExportError {
    return exportError(
      "binding",
      path,
      index,
      "A representable glTF FLOAT",
      "Narrowing this component leaves the binary32 domain.",
      "Supply a representable attribute in the model's local frame.",
    );
  }

  function capacity(): IAutoMovieExportError {
    return exportError(
      "capacity",
      path,
      values.length,
      "A stream inside the binary budget",
      "The stream would exceed the available buffer size.",
      "Reduce the selection or provide sufficient byte capacity.",
    );
  }
}
