import { AutoMovieGeometryRenderInventoryOperations } from "@automovie/geometry";
import type {
  IAutoMovieBone,
  IAutoMovieExportError,
  IAutoMovieMesh,
  IAutoMovieMeshMorphTarget,
  IAutoMovieModelPart,
  IAutoMovieResult,
  IAutoMovieSkeleton,
  IAutoMovieTransform,
} from "@automovie/interface";

import type { AutoMovieExport } from "../../../export";
import { exportError } from "../admission/exportError";
import type { ISettledShapeFrame } from "./ISettledShapeFrame";
import type { IShapePiece } from "./IShapePiece";
import type { IShapeSupport } from "./IShapeSupport";
import { copyShapePiece } from "./copyShapePiece";
import { detachShapeMesh } from "./detachShapeMesh";
import { indexShapeSupport } from "./indexShapeSupport";
import { inspectShapeRig } from "./inspectShapeRig";
import { visitShapeRows } from "./visitShapeRows";

/**
 * Check a single edit and budget all detached payloads before copying any.
 *
 * What does not fit the template is told and left at the template's own state: a part
 * keeps its shape, a joint its rest and a target its neutral weight. The capture fails
 * only when its allowance does not hold the copies.
 */
export function captureEditedShape(
  props: AutoMovieExport.IShape,
): IAutoMovieResult<AutoMovieExport.ICapturedShape, IAutoMovieExportError, null> {
  const { revision, model, weights } = props;
  const errors: IAutoMovieExportError[] = [];
  if (!revision.trim())
    errors.push(exportError("revision", "revision", revision, "A committed generation",
      "The edit has no revision.", "Pin a generation before capture."));
  const master: Float64Array = props.frame.positions;
  const size: number = Math.floor(master.length / 3);
  const directions: Float64Array = props.frame.normals;
  const paired: boolean = directions.length === master.length;
  if (master.length !== 3 * size || !size || !paired)
    invalid("frame", master.length, `The master needs paired position and normal triples. ${
      size ? "Its whole triples are used, and missing normals are derived from the surface." : "Every part keeps the template's shape."}`);
  if (weights.length !== (props.frame.morphDeltas?.length ?? 0))
    invalid("weights", weights.length, "There is not one evaluated weight per target. A target without one stays neutral.");
  const broken: number = unfit(master);
  if (broken >= 0)
    invalid("frame.positions", broken, "A captured component does not fit a glTF float. The parts that use it keep the template's shape.");
  const crooked: number = paired ? unfit(directions) : -1;
  if (crooked >= 0)
    invalid("frame.normals", crooked, "A captured component does not fit a glTF float. The normals are derived from the surface.");
  let entries: number = 0;
  let lookupCost: number = 0;
  const deltas: readonly AutoMovieExport.IShapeDelta[] = (props.frame.morphDeltas ?? []).map(
    (
      delta: AutoMovieExport.IShapeDelta,
      slot: number,
    ): AutoMovieExport.IShapeDelta => {
      if (!inspectDelta(delta, `frame.morphDeltas[${slot}]`))
        return { name: delta.name, indices: new Uint32Array(0), positions: new Float32Array(0), normals: null };
      if (delta.indices) {
        // Binary search takes at most the bit length of the supported row count.
        entries += delta.indices.length;
        if (delta.indices.length)
          lookupCost += 32 - Math.clz32(delta.indices.length);
      }
      return delta;
    },
  );
  const frame: ISettledShapeFrame = {
    positions: master.length === 3 * size
      ? master
      : master.subarray(0, 3 * size),
    normals: paired && crooked < 0 ? directions : null,
    morphDeltas: deltas,
  };
  const rig: ReturnType<typeof inspectShapeRig> = inspectShapeRig(
    model.skeleton,
    props.frame,
    errors,
  );
  let captureBytes: number = rig.bytes + deltas.length * 8;
  const prepared: Map<
    IAutoMovieModelPart,
    AutoMovieGeometryRenderInventoryOperations.IPreparedMeshBuffers
  > = new Map();
  const parts: Map<string, IAutoMovieModelPart> = new Map();
  for (const part of model.parts) {
    if (parts.has(part.id))
      invalid("model.parts", part.id, "Two parts of the template share this name. The edit reaches the first.");
    else parts.set(part.id, part);
    if (part.geometry.type === "mesh") {
      const buffers:
        | AutoMovieGeometryRenderInventoryOperations.IPreparedMeshBuffers
        | undefined =
        AutoMovieGeometryRenderInventoryOperations.readPreparedMeshBuffers(
          part.geometry.mesh,
        );
      if (buffers) prepared.set(part, buffers);
    }
  }
  const pieces: Map<IAutoMovieModelPart, IShapePiece> = new Map();
  let mapped: number = 0;
  if (!props.parts.length)
    invalid("parts", 0, "No part is named, so the template is captured without an edit.");
  for (const [slot, { id, vertices }] of props.parts.entries()) {
    const path: string = `parts[${slot}]`;
    const part: IAutoMovieModelPart | undefined = parts.get(id);
    if (part?.geometry.type !== "mesh" || pieces.has(part)) {
      invalid(
        path,
        id,
        "The name belongs to no mesh of the template or to a part named before. It changes nothing.",
      );
      continue;
    }
    const mesh: IAutoMovieMesh = part.geometry.mesh;
    const count: number = vertices?.length ?? size;
    const length: number = prepared.get(part)?.positions?.length ??
      mesh.positions.length;
    let vertexOutOfRange: boolean = false;
    let unusable: boolean = false;
    if (vertices === null) unusable = broken >= 0;
    else
      for (let vi: number = 0; vi < vertices.length; ++vi) {
        const vertex: number = vertices[vi]!;
        if (vertex >= size) {
          vertexOutOfRange = true;
          break;
        }
        if (broken >= 0 && !unusable)
          unusable = unfit(master.subarray(3 * vertex, 3 * vertex + 3)) >= 0;
      }
    if (!count || length !== 3 * count || vertexOutOfRange) {
      invalid(
        path + ".vertices",
        id,
        "The vertex map does not cover the part using only master indices. The part keeps the template's shape.",
      );
      continue;
    }
    if (unusable) continue;
    const targets: (IAutoMovieMeshMorphTarget | undefined)[] = deltas.map(
      (
        { name }: AutoMovieExport.IShapeDelta,
        index: number,
      ): IAutoMovieMeshMorphTarget | undefined =>
        mesh.targets?.[index]?.name === name
          ? mesh.targets[index]
          : mesh.targets?.find(
              (target: IAutoMovieMeshMorphTarget): boolean => target.name === name,
            ),
    );
    if ((mesh.targets?.length ?? 0) !== deltas.length ||
      deltas.some((
        delta: AutoMovieExport.IShapeDelta,
        index: number,
      ): boolean =>
        mesh.targets![index]!.name !== delta.name))
      invalid(
        path,
        id,
        "The transported targets do not match the template's order. The part takes the targets of the edit, each with the driver of the template's target of that name.",
      );
    captureBytes += count * (frame.normals ? 48 : 24);
    if (vertices) mapped += count;
    const rows: number[] = deltas.map(
      (delta: AutoMovieExport.IShapeDelta): number =>
        delta.indices ? (vertices ? 0 : delta.indices.length) : count,
    );
    pieces.set(part, { mesh, vertices, rows, targets });
  }
  // Use one inverse index for large regional edits. For a tiny slice the
  // binary search is cheaper and needs no master-sized working storage.
  const workspace: number = 4 * (size + 1 + 2 * entries);
  const support: IShapeSupport | undefined = Number.isSafeInteger(props.captureBytes) &&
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
    !Number.isSafeInteger(captureBytes) || captureBytes > props.captureBytes) {
    errors.push(
      exportError(
        "capacity",
        "captureBytes",
        captureBytes,
        "A safe byte allowance covering all copies",
        "The edited payload cannot fit within the supplied capacity.",
        "Increase the capture allowance.",
      ),
    );
    return { success: false, value: null, errors };
  }

  const defaults: Float64Array = new Float64Array(deltas.length);
  for (
    let index: number = 0;
    index < Math.min(defaults.length, weights.length);
    ++index
  ) {
    const weight: number | undefined = weights[index];
    if (weight === undefined) {
      if (
        !(index in
        weights) ||
        [...pieces.values()].some((
        { targets }: IShapePiece,
      ): boolean => !!targets[index]?.driver)
      )
        invalid(`weights[${index}]`, index, "The slot is absent, or its driven target has no evaluated value. It stays neutral.");
      continue;
    }
    // Detect non-finite weights or binary32 overflow before glTF serialization.
    if (Math.abs(Math.fround(weight)) < Infinity) defaults[index] = weight;
    else invalid(`weights[${index}]`, index, "The target weight does not fit a glTF float. It stays neutral.");
  }
  const skeleton: IAutoMovieSkeleton | null = model.skeleton && props.frame.restTransforms
    ? {
        ...model.skeleton,
        bones: model.skeleton.bones.map(
          (bone: IAutoMovieBone): IAutoMovieBone => {
            const rest: IAutoMovieTransform | undefined = rig.restTransforms[bone.bone];
            return rest ? { ...bone, rest: structuredClone(rest) } : bone;
          },
        ),
      }
    : model.skeleton;
  const edited: IAutoMovieModelPart[] = model.parts.map(
    (part: IAutoMovieModelPart): IAutoMovieModelPart => {
      const piece: IShapePiece | undefined = pieces.get(part);
      const buffers:
        | AutoMovieGeometryRenderInventoryOperations.IPreparedMeshBuffers
        | undefined = prepared.get(part);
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
      restFrames: structuredClone(rig.restFrames),
      captureBytes,
    },
    ...(errors.length ? { warnings: errors } : {}),
  };

  /** Whether a delta addresses the master. Each fault of an unusable one is told. */
  function inspectDelta(
    delta: AutoMovieExport.IShapeDelta,
    path: string,
  ): boolean {
    const { indices, positions, normals }: AutoMovieExport.IShapeDelta = delta;
    const before: number = errors.length;
    const neutral: string = "The target changes nothing.";
    const rows: number = indices?.length ?? size;
    if (
      positions.length !== 3 * rows ||
      (normals &&
      normals.length !== 3 * rows)
    )
      invalid(path, delta.name, `The target has not one triple per supported vertex. ${neutral}`);
    if (indices) {
      let previous: number = -1;
      for (let idx: number = 0; idx < indices.length; ++idx) {
        const vertex: number = indices[idx]!;
        if (vertex <= previous || vertex >= size) {
          invalid(
            path + ".indices",
            vertex,
            `The support does not increase strictly within the master. ${neutral}`,
          );
          break;
        }
        previous = vertex;
      }
    }
    for (
      const [field, values] of
      [
        ["positions", positions],
        ["normals", normals],
      ] as const
    ) {
      const index: number = values ? unfit(values) : -1;
      if (index >= 0)
        invalid(`${path}.${field}`, index, `A captured component does not fit a glTF float. ${neutral}`);
    }
    return errors.length === before;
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

/** Index of the first component that binary32 cannot hold as a number, or -1. */
function unfit(values: Float64Array | Float32Array): number {
  for (let i: number = 0; i < values.length; ++i)
    if (!(Math.abs(Math.fround(values[i]!)) < Infinity)) return i;
  return -1;
}
