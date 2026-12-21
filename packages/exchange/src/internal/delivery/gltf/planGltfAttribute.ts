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
  let squared: number = 0;
  let exactPositions: boolean = position;
  for (let i: number = 0; i < values.length; ++i) {
    const value: number = values[i]!;
    if (indices) {
      if (
        !Number.isInteger(value) ||
        value < 0 ||
        value >= vertices ||
        value >= 0xffffffff
      )
        return exportError("binding", path, i, "An addressable vertex index",
          "An index falls outside the vertex stream or uses the restart code.",
          "Remap the triangle to a valid vertex or split the primitive.");
      largest = Math.max(largest, value);
    } else {
      const encoded: number = Math.fround(value);
      // Detect non-finite values or binary32 overflow before publishing a glTF FLOAT component.
      const validFloat: boolean = encoded > -Infinity && encoded < Infinity;
      if (!validFloat)
        return exportError("binding", path, i, "A representable glTF FLOAT",
          "Narrowing this component leaves the binary32 domain.",
          "Supply a representable attribute in the model's local frame.");
      if (packed) packed[i] = encoded;
      if (position) {
        if (encoded !== value) exactPositions = false;
        const axis: number = i % 3;
        min[axis] = Math.min(min[axis]!, encoded);
        max[axis] = Math.max(max[axis]!, encoded);
      } else {
        if (semantic === "NORMAL") {
          squared += encoded * encoded;
          if (i % 3 === 2) {
            // A rounded unit vector has relative norm error at most the
            // binary32 unit roundoff. Allow a second roundoff for the input.
            if (Math.abs(Math.sqrt(squared) - 1) > 1 / (1 << 23))
              return exportError("binding", path, i, "A unit normal",
                "The normal has no portable unit direction.", "Supply normalized vertex normals.");
            squared = 0;
          }
        }
        if (semantic === "COLOR_0" && (value < 0 || value > 1))
          return exportError("binding", path, i, "Linear color in the unit interval",
            "The color is outside the glTF range.", "Correct the vertex color.");
        const delta: number = Math.abs((original === values ? value : original[i]!) - encoded);
        if (delta > maximum) {
          maximum = delta;
          witness = i;
        }
      }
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
