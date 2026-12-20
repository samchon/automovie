import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieMesh,
  IAutoMovieMeshMorphTarget,
  IAutoMovieMeshSkin,
} from "@automovie/interface";

import { readPreparedMeshBuffers } from "../skin-rig/archive/readPreparedMeshBuffers";
import type { IHumanAttachment } from "./IHumanAttachment";
import type { IHumanAttachmentKeys } from "./IHumanAttachmentKeys";
import type { IHumanAttachmentPart } from "./IHumanAttachmentPart";
import type { IHumanAttachmentPose } from "./IHumanAttachmentPose";
import { poseHumanAttachment } from "./poseHumanAttachment";

/**
 * Bind hair geometry to the body's own joints and shapes.
 *
 * Port of `charbaby` at 047e164d (MIT License, Copyright (c) 2026 charbaby
 * contributors), `blender/lid_attachments.py`:
 * - `Rim.sample` reads any per-vertex skin data at a root by its shares of the
 *   skin around it. Joint weights are read this way, so everything that hangs
 *   on one root takes one binding.
 * - `bind_section` places the geometry on the rest skin and again on the skin
 *   each body shape alone would give, and stores the difference as a
 *   displacement from rest.
 * - `write_attachment` names each shape after the body's and leaves out one
 *   that moves nothing. Its 1e-5 m threshold and its smoothing of neighbouring
 *   cards are not taken: a shape is left out only if every vertex stays where
 *   it was.
 *
 * A shape keeps the body's driver, so corrective, expression and bone motion
 * reach skin and hair through the same weights.
 *
 * A shape that a key pose samples takes pose space deformation instead (Lewis,
 * Cordner and Fong, "Pose Space Deformation", SIGGRAPH 2000), the method that
 * makes the body's own lid shapes. The geometry is placed on the posed skin, the
 * posed joints are undone, and what the shapes before it already give is taken
 * away. Skin and hair then agree at every key pose.
 *
 * @param body Prepared skinned body the geometry is bound to.
 * @param attachment Geometry of one side. Its buffers are overwritten.
 * @param keys Key poses of the body's driven shapes. None by default.
 * @throws {Error} If the body has no skin, or a key pose flattens the skin.
 */
export function bindHumanAttachment(
  body: IAutoMovieMesh,
  attachment: IHumanAttachment,
  keys?: IHumanAttachmentKeys,
): IHumanAttachmentPart {
  const skin: IAutoMovieMeshSkin | null = body.skin;
  if (skin === null) throw new Error("Hair needs a skinned body.");
  const current: Float64Array = Float64Array.from(
    readPreparedMeshBuffers(body)?.positions ?? body.positions,
  );
  const { draw }: IHumanAttachment = attachment;
  attachment.write(current);
  const positions: Float32Array = draw.positions.slice();
  const normals: Float32Array = draw.normals.slice();
  const vertices: number = positions.length / 3;

  const stride: 4 | 8 = skin.influences ?? 4;
  const boneIndices: Uint16Array = new Uint16Array(stride * vertices);
  const weights: Float32Array = new Float32Array(stride * vertices);
  let dropped: number = 0;
  let next: number = 0;
  for (const root of attachment.roots) {
    const joints: Map<number, number> = new Map();
    for (const [vertex, share] of root.shares)
      for (let k: number = stride * vertex; k < stride * (vertex + 1); ++k) {
        const weight: number = share * skin.weights[k]!;
        if (weight > 0)
          joints.set(skin.boneIndices[k]!, (joints.get(skin.boneIndices[k]!) ?? 0) + weight);
      }
    const kept: [number, number][] = [...joints].sort(
      (a: [number, number], b: [number, number]): number => b[1] - a[1] || a[0] - b[0],
    ).slice(0, stride);
    const total: number = kept.reduce(
      (sum: number, [, weight]: [number, number]): number => sum + weight,
      0,
    );
    dropped = Math.max(dropped, 1 - total);
    for (let i: number = 0; i < root.count; ++i) {
      const at: number = stride * (next + i);
      kept.forEach(([joint, weight]: [number, number], slot: number): void => {
        boneIndices[at + slot] = joint;
        weights[at + slot] = weight / total;
      });
    }
    next += root.count;
  }
  if (next !== vertices)
    throw new Error("The hair's roots do not cover its vertices.");

  const bound: IAutoMovieMeshSkin = {
    ...(skin.influences === undefined ? {} : { influences: skin.influences }),
    joints: skin.joints,
    ...(skin.rollHelpers === undefined ? {} : { rollHelpers: skin.rollHelpers }),
    boneIndices,
    weights,
    ...(skin.method === undefined ? {} : { method: skin.method }),
  };
  const poses: ReturnType<typeof poseHumanAttachment> = keys === undefined
    ? new Map()
    : poseHumanAttachment(keys, probeOf(attachment.roots, positions, bound, stride));
  const shapes: Map<string, IShape> = new Map();
  const owned: Set<number> = new Set(Array.from(attachment.vertices));
  const sources: readonly IAutoMovieMeshMorphTarget[] = body.targets ?? [];
  for (const target of sources) {
    if (poses.has(target.name)) continue;
    const touched: Map<number, number> = new Map();
    if (target.indices === null || target.indices === undefined)
      for (const vertex of owned) touched.set(vertex, vertex);
    else for (let row: number = 0; row < target.indices.length; ++row) {
      const vertex: number = target.indices[row]!;
      if (owned.has(vertex)) touched.set(vertex, row);
    }
    if (touched.size === 0) continue;
    const rest: [number, number][] = [];
    for (const [vertex, row] of touched)
      for (let k: number = 0; k < 3; ++k) {
        rest.push([3 * vertex + k, current[3 * vertex + k]!]);
        current[3 * vertex + k]! += target.positions[3 * row + k]!;
      }
    attachment.write(current);
    for (const [slot, value] of rest) current[slot] = value;
    shapes.set(target.name, {
      shift: draw.positions.map((value: number, k: number): number => value - positions[k]!),
      turn: draw.normals.map((value: number, k: number): number => value - normals[k]!),
    });
  }
  // A key pose also moves shapes without keys, so those come first.
  for (const { name } of sources) {
    const pose: (() => IHumanAttachmentPose) | undefined = poses.get(name);
    if (pose !== undefined) shapes.set(name, undo(name, pose()));
  }

  const targets: IAutoMovieMeshMorphTarget[] = [];
  for (const target of sources) {
    const shape: IShape | undefined = shapes.get(target.name);
    if (shape === undefined) continue;
    const { shift, turn }: IShape = shape;
    const moved: number[] = [];
    for (let vertex: number = 0; vertex < vertices; ++vertex)
      if ([0, 1, 2].some((k: number): boolean =>
        shift[3 * vertex + k] !== 0 || turn[3 * vertex + k] !== 0)) moved.push(vertex);
    if (moved.length === 0) continue;
    const pick = (values: Float32Array): Float32Array =>
      Float32Array.from(
        { length: 3 * moved.length },
        (_: unknown, k: number): number => values[3 * moved[Math.floor(k / 3)]! + k % 3]!,
      );
    targets.push({
      name: target.name,
      indices: moved.length === vertices ? null : Uint32Array.from(moved),
      positions: pick(shift),
      normals: pick(turn),
      ...(target.driver === undefined ? {} : { driver: target.driver }),
    });
  }

  return {
    mesh: {
      positions: Array.from(positions),
      normals: Array.from(normals),
      uvs: Array.from(attachment.uvs),
      indices: Array.from(attachment.indices),
      skin: bound,
      ...(targets.length === 0 ? {} : { targets }),
    },
    dropped,
  };

  /** What a keyed shape must add at its own pose, before the joints move it. */
  function undo(name: string, pose: IHumanAttachmentPose): IShape {
    const { probe, weights: active }: IHumanAttachmentPose = pose;
    attachment.write(pose.body);
    const prior: [IShape, number][] = [...shapes].flatMap(
      ([other, shape]: [string, IShape]): [IShape, number][] => {
        const weight: number = active.get(other) ?? 0;
        return weight === 0 ? [] : [[shape, weight]];
      },
    );
    const shift: Float32Array = new Float32Array(3 * vertices);
    const turn: Float32Array = new Float32Array(3 * vertices);
    let vertex: number = 0;
    attachment.roots.forEach((root: IHumanAttachment["roots"][number], index: number): void => {
      const origin: AutoMovieVector3Tuple = at(probe, 4 * index);
      const anchor: AutoMovieVector3Tuple = at(positions, vertex);
      const [x, y, z]: AutoMovieVector3Tuple[] = [1, 2, 3].map(
        (axis: number): AutoMovieVector3Tuple =>
          AutoMovieGeometrySolidVector.sub(at(probe, 4 * index + axis), origin),
      );
      for (const end: number = vertex + root.count; vertex < end; ++vertex) {
        const place: AutoMovieVector3Tuple | null = AutoMovieGeometrySolidVector.solve3(
          x!, y!, z!, AutoMovieGeometrySolidVector.sub(at(draw.positions, vertex), origin),
        );
        const normal: AutoMovieVector3Tuple | null = AutoMovieGeometrySolidVector.solve3(
          x!, y!, z!, at(draw.normals, vertex),
        );
        if (place === null || normal === null)
          throw new Error(`The key pose of ${name} flattens the skin under a hair.`);
        const size: number = Math.hypot(...normal);
        for (let k: number = 0; k < 3; ++k) {
          const slot: number = 3 * vertex + k;
          let here: number = anchor[k]! + place[k]! - positions[slot]!;
          let facing: number = normal[k]! / size - normals[slot]!;
          for (const [shape, weight] of prior) {
            here -= weight * shape.shift[slot]!;
            facing -= weight * shape.turn[slot]!;
          }
          shift[slot] = here;
          turn[slot] = facing;
        }
      }
    });
    return { shift, turn };
  }
}

/** One shape's displacement of every attachment vertex. */
interface IShape {
  readonly shift: Float32Array;
  readonly turn: Float32Array;
}

/**
 * Four points per root, its first vertex and one metre along each axis, whose
 * posed places give the affine map the root's joints make.
 */
function probeOf(
  roots: IHumanAttachment["roots"],
  positions: ArrayLike<number>,
  skin: IAutoMovieMeshSkin,
  stride: number,
): IAutoMovieMesh {
  const points: number[] = [];
  const boneIndices: number[] = [];
  const weights: number[] = [];
  let vertex: number = 0;
  for (const root of roots) {
    for (let corner: number = 0; corner < 4; ++corner) {
      for (let k: number = 0; k < 3; ++k)
        points.push(positions[3 * vertex + k]! + (k === corner - 1 ? 1 : 0));
      for (let k: number = stride * vertex; k < stride * (vertex + 1); ++k) {
        boneIndices.push(skin.boneIndices[k]!);
        weights.push(skin.weights[k]!);
      }
    }
    vertex += root.count;
  }
  return {
    positions: points,
    normals: null,
    uvs: null,
    indices: Array.from({ length: points.length / 3 }, (_: unknown, k: number): number => k)
      .filter((k: number): boolean => k % 4 !== 3),
    skin: { ...skin, boneIndices, weights },
  };
}

function at(values: ArrayLike<number>, index: number): AutoMovieVector3Tuple {
  return [values[3 * index]!, values[3 * index + 1]!, values[3 * index + 2]!];
}
