import { AutoMovieGeometryRenderInventoryOperations } from "@automovie/geometry";
import type {
  IAutoMovieBone,
  IAutoMovieExportError,
  IAutoMovieMesh,
  IAutoMovieModelPart,
  IAutoMovieResult,
  IAutoMovieSkeleton,
  IAutoMovieTransform,
} from "@automovie/interface";

import type { AutoMovieExport } from "../../../export";
import { exportError } from "../admission/exportError";
import type { IShapePiece } from "./IShapePiece";
import type { IShapeSupport } from "./IShapeSupport";
import { copyShapePiece } from "./copyShapePiece";
import { countMeshStreamBytes } from "./countMeshStreamBytes";
import { detachShapeMesh } from "./detachShapeMesh";
import { indexShapeSupport } from "./indexShapeSupport";
import { inspectShapeRig } from "./inspectShapeRig";
import { visitShapeRows } from "./visitShapeRows";

/** Validate a single edit and budget all detached payloads before copying any. */
export function captureEditedShape(
  props: AutoMovieExport.IShape,
): IAutoMovieResult<AutoMovieExport.ICapturedShape, IAutoMovieExportError, null> {
  const { frame, revision, model, weights } = props;
  const errors: IAutoMovieExportError[] = [];
  if (!revision.trim())
    errors.push(exportError("revision", "revision", revision, "A committed generation",
      "The edit has no revision.", "Pin a generation before capture."));
  const size: number = frame.positions.length / 3;
  const deltas: readonly AutoMovieExport.IShapeDelta[] = frame.morphDeltas ??
    [];
  if (
    !Number.isInteger(size) ||
    !size ||
    frame.normals.length !== frame.positions.length
  )
    invalid("frame", frame.positions.length, "The master needs paired position and normal triples.");
  if (weights.length !== deltas.length)
    invalid("weights", weights.length, "Supply one evaluated weight per target.");
  let entries: number = 0;
  let lookupCost: number = 0;
  const names: Set<string> = new Set();
  for (const [slot, delta] of deltas.entries()) {
    const rows: number = delta.indices?.length ?? size;
    const path: string = `frame.morphDeltas[${slot}]`;
    if (!delta.name.trim() || names.has(delta.name) || delta.positions.length !== 3 * rows ||
      (delta.normals && delta.normals.length !== 3 * rows))
      invalid(path, delta.name, "Each target needs a unique name and one triple per supported vertex.");
    names.add(delta.name);
    if (delta.indices) {
      // Binary search takes at most the bit length of the supported row count.
      entries += delta.indices.length;
      if (delta.indices.length)
        lookupCost += 32 - Math.clz32(delta.indices.length);
      let previous: number = -1;
      const deltaIndices: Uint32Array = delta.indices;
      for (let idx: number = 0; idx < deltaIndices.length; ++idx) {
        const vertex: number = deltaIndices[idx]!;
        if (vertex <= previous || vertex >= size) {
          invalid(
            path + ".indices",
            vertex,
            "Support must increase strictly within the master.",
          );
          break;
        }
        previous = vertex;
      }
    }
  }
  const rigBytes: number = inspectShapeRig(model.skeleton, frame, errors);
  let captureBytes: number = rigBytes + deltas.length * 8;
  const prepared: Map<
    string,
    AutoMovieGeometryRenderInventoryOperations.IPreparedMeshBuffers
  > = new Map();
  const parts: Map<string, IAutoMovieModelPart> = new Map();
  for (const part of model.parts) {
    if (parts.has(part.id))
      invalid("model.parts", part.id, "Ambiguous template part.");
    parts.set(part.id, part);
    if (part.geometry.type === "mesh") {
      const buffers:
        | AutoMovieGeometryRenderInventoryOperations.IPreparedMeshBuffers
        | undefined =
        AutoMovieGeometryRenderInventoryOperations.readPreparedMeshBuffers(
          part.geometry.mesh,
        );
      if (buffers) prepared.set(part.id, buffers);
    }
  }
  const pieces: Map<string, IShapePiece> = new Map();
  let mapped: number = 0;
  if (!props.parts.length) invalid("parts", 0, "No parts captured.");
  for (const [slot, { id, vertices }] of props.parts.entries()) {
    const path: string = `parts[${slot}]`;
    const part: IAutoMovieModelPart | undefined = parts.get(id);
    if (part?.geometry.type !== "mesh" || pieces.has(id)) {
      invalid(path, id, "Each part must identify a distinct mesh.");
      continue;
    }
    const mesh: IAutoMovieMesh = part.geometry.mesh;
    const count: number = vertices?.length ?? size;
    const length: number = prepared.get(id)?.positions?.length ??
      mesh.positions.length;
    let vertexOutOfRange: boolean = false;
    if (vertices !== null) {
      for (let vi: number = 0; vi < vertices.length; ++vi)
        if (vertices[vi]! >= size) {
          vertexOutOfRange = true;
          break;
        }
    }
    if (!count || length !== 3 * count || vertexOutOfRange) {
      invalid(
        path + ".vertices",
        id,
        "The vertex map must cover the part using only master indices.",
      );
      continue;
    }
    if ((mesh.targets?.length ?? 0) !== deltas.length ||
      deltas.some((
        target: AutoMovieExport.IShapeDelta,
        index: number,
      ): boolean =>
        mesh.targets![index]!.name !== target.name)) {
      invalid(
        path,
        id,
        "The transported targets must match the template order, including empty targets.",
      );
      continue;
    }
    captureBytes += count * 48;
    if (vertices) mapped += count;
    const rows: number[] = deltas.map(
      (delta: AutoMovieExport.IShapeDelta): number =>
        delta.indices ? (vertices ? 0 : delta.indices.length) : count,
    );
    pieces.set(id, { mesh, vertices, rows });
  }
  // The frame replaces these two arrays of a captured piece, which are counted above.
  for (const [id, buffers] of prepared)
    captureBytes += countMeshStreamBytes(
      buffers,
      pieces.has(id) ? ["positions", "normals"] : [],
    );

  // Use one inverse index for large regional edits. For a tiny slice the
  // binary search is cheaper and needs no master-sized working storage.
  const workspace: number = 4 * (size + 1 + 2 * entries);
  const support: IShapeSupport | undefined = !errors.length && Number.isSafeInteger(props.captureBytes) &&
    entries <= 0xffffffff &&
    mapped * lookupCost > size + 2 * entries && workspace <= props.captureBytes - captureBytes
    ? indexShapeSupport(size, deltas, entries) : undefined;
  for (const { rows, vertices } of pieces.values()) {
    if (vertices && entries)
      visitShapeRows(vertices, deltas, support, (slot: number): void => { ++rows[slot]!; });
    for (const [slot, delta] of deltas.entries())
      captureBytes +=
        rows[slot]! * ((delta.indices ? 4 : 0) +
        (delta.normals ? 24 : 12));
  }
  if (!Number.isSafeInteger(props.captureBytes) || props.captureBytes < 1 ||
    !Number.isSafeInteger(captureBytes) || captureBytes > props.captureBytes)
    errors.push(exportError("capacity", "captureBytes", captureBytes, "A safe byte allowance covering all copies",
      "The edited payload cannot fit within the supplied capacity.", "Increase the capture allowance."));

  check(frame.positions, "frame.positions");
  check(frame.normals, "frame.normals");
  for (const [slot, delta] of deltas.entries()) {
    check(delta.positions, `frame.morphDeltas[${slot}].positions`);
    if (delta.normals)
      check(delta.normals, `frame.morphDeltas[${slot}].normals`);
  }
  if (errors.length) return { success: false, value: null, errors };

  const defaults: Float64Array = new Float64Array(deltas.length);
  for (let index: number = 0; index < defaults.length; ++index) {
    const weight: number | undefined = weights[index];
    if (weight === undefined) {
      if (!(index in
        weights) || props.parts.some((
        part: AutoMovieExport.IShapePart,
      ): boolean =>
        !!pieces.get(part.id)!.mesh.targets![index]!.driver))
        invalid(`weights[${index}]`, index, "Every slot must be present and driven targets require evaluated values.");
      continue;
    }
    // Reject non-finite weights or binary32 overflow before glTF serialization.
    const encodedWeight: number = Math.fround(weight);
    const validWeight: boolean =
      encodedWeight > -Infinity && encodedWeight < Infinity;
    if (!validWeight)
      invalid(`weights[${index}]`, index, "The target weight does not fit a glTF float.");
    defaults[index] = weight;
  }
  if (errors.length) return { success: false, value: null, errors };
  const skeleton: IAutoMovieSkeleton | null = model.skeleton && frame.restTransforms ? {
    ...model.skeleton,
    bones: model.skeleton.bones.map((bone: IAutoMovieBone): IAutoMovieBone => {
      const rest: IAutoMovieTransform | undefined = frame.restTransforms![bone.bone];
      return rest ? { ...bone, rest: structuredClone(rest) } : bone;
    }),
  } : model.skeleton;
  const edited: IAutoMovieModelPart[] = model.parts.map(
    (part: IAutoMovieModelPart): IAutoMovieModelPart => {
      const piece: IShapePiece | undefined = pieces.get(part.id);
      const buffers:
        | AutoMovieGeometryRenderInventoryOperations.IPreparedMeshBuffers
        | undefined = prepared.get(part.id);
      if ((!piece && !buffers) || part.geometry.type !== "mesh") return part;
      const mesh: IAutoMovieMesh = piece
        ? copyShapePiece(piece, frame, buffers, support)
        : detachShapeMesh(part.geometry.mesh, buffers);
      return { ...part, geometry: { type: "mesh", mesh } };
    },
  );
  return {
    success: true,
    value: {
      revision,
      model: { ...model, skeleton, parts: edited },
      weights: defaults,
      restFrames: structuredClone(frame.restFrames ?? {}),
      captureBytes,
    },
  };

  function check(values: Float64Array | Float32Array, path: string): void {
    const len: number = values.length;
    if (values instanceof Float32Array) {
      for (let i: number = 0; i < len; ++i) {
        // Reject non-finite components before glTF serialization.
        if (Math.abs(values[i]!) < Infinity) continue;
        invalid(path, i, "A captured component does not fit a glTF float.");
        break;
      }
      return;
    }
    for (let i: number = 0; i < len; ++i) {
      // Reject non-finite components or binary32 overflow before glTF serialization.
      if (Math.abs(Math.fround(values[i]!)) < Infinity) continue;
      invalid(path, i, "A captured component does not fit a glTF float.");
      break;
    }
  }

  function invalid(path: string, value: number | string, reason: string): void {
    errors.push(
      exportError(
        "binding",
        path,
        value,
        "Coherent committed geometry, rig and defaults",
        reason,
        "Reacquire the complete master and its matching topology.",
      ),
    );
  }
}
