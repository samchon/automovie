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
 * A root reads the joint weights by its shares of the skin around it, so
 * everything that hangs on one root takes one binding. The geometry is placed on
 * the rest skin and again on the skin that each body shape alone would give, and
 * the difference is stored as a displacement from rest. A shape is left out only if
 * every vertex stays where it was.
 *
 * A shape keeps the body's driver, so corrective, expression and bone motion
 * reach skin and hair through the same weights.
 *
 * A shape that a key pose samples takes pose space deformation instead, the method that
 * makes the body's own lid shapes. The geometry is placed on the posed skin, the
 * posed joints are undone, and what the shapes before it already give is taken
 * away. Skin and hair then agree at every key pose.
 *
 * @reference charbaby blender/lid_attachments.py at 047e164d (MIT), `Rim.sample`,
 *   `bind_section` and `write_attachment`, ported without the threshold of 1e-5 m
 *   and the smoothing of neighbouring cards; https://github.com/directed-games/charbaby
 * @reference Lewis, Cordner and Fong 2000, "Pose Space Deformation", SIGGRAPH.
 *
 * @param body Prepared skinned body the geometry is bound to.
 * @param attachment Geometry of one side. Its buffers are overwritten.
 * @param keys Key poses of the body's driven shapes. None by default.
 * @throws {Error} If the body has no skin.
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

  const stride: number = skin.influences ?? 4;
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
  const lost: string[] = [];
  const poses: ReturnType<typeof poseHumanAttachment> = keys === undefined
    ? new Map()
    : poseHumanAttachment(
        keys,
        probeOf(attachment.roots, positions, bound, stride),
        lost,
      );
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
    for (let i: number = 0; i < rest.length; ++i) {
      const pair: [number, number] = rest[i]!;
      current[pair[0]] = pair[1];
    }
    const len: number = positions.length;
    const shift: Float32Array = new Float32Array(len);
    const turn: Float32Array = new Float32Array(len);
    const drawnPositions: Float32Array = draw.positions;
    const drawnNormals: Float32Array = draw.normals;
    for (let k: number = 0; k < len; ++k) {
      shift[k] = drawnPositions[k]! - positions[k]!;
      turn[k] = drawnNormals[k]! - normals[k]!;
    }
    shapes.set(target.name, { shift, turn });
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
    for (let vertex: number = 0; vertex < vertices; ++vertex) {
      const v3: number = 3 * vertex;
      if (
        shift[v3] !== 0 || shift[v3 + 1] !== 0 || shift[v3 + 2] !== 0 ||
        turn[v3] !== 0 || turn[v3 + 1] !== 0 || turn[v3 + 2] !== 0
      )
        moved.push(vertex);
    }
    const movedCount: number = moved.length;
    if (movedCount === 0) continue;
    const outPos: Float32Array = new Float32Array(3 * movedCount);
    const outNorm: Float32Array = new Float32Array(3 * movedCount);
    for (let i: number = 0; i < movedCount; ++i) {
      const src: number = 3 * moved[i]!;
      const dst: number = 3 * i;
      outPos[dst] = shift[src]!;
      outPos[dst + 1] = shift[src + 1]!;
      outPos[dst + 2] = shift[src + 2]!;
      outNorm[dst] = turn[src]!;
      outNorm[dst + 1] = turn[src + 1]!;
      outNorm[dst + 2] = turn[src + 2]!;
    }
    targets.push({
      name: target.name,
      indices: movedCount === vertices ? null : Uint32Array.from(moved),
      positions: outPos,
      normals: outNorm,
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
    lost,
  };

  /** What a keyed shape must add at its own pose, before the joints move it. */
  function undo(name: string, pose: IHumanAttachmentPose): IShape {
    const { probe, weights: active }: IHumanAttachmentPose = pose;
    attachment.write(pose.body);
    const prior: [IShape, number][] = [];
    for (const [other, shape] of shapes) {
      const weight: number = active.get(other) ?? 0;
      if (weight !== 0) prior.push([shape, weight]);
    }
    const shift: Float32Array = new Float32Array(3 * vertices);
    const turn: Float32Array = new Float32Array(3 * vertices);
    const drawnPositions: Float32Array = draw.positions;
    const drawnNormals: Float32Array = draw.normals;
    const priorCount: number = prior.length;
    let vertex: number = 0;
    for (let index: number = 0; index < attachment.roots.length; ++index) {
      const root: IHumanAttachment["roots"][number] = attachment.roots[index]!;
      const p0: number = 12 * index;
      const ox: number = probe[p0]!;
      const oy: number = probe[p0 + 1]!;
      const oz: number = probe[p0 + 2]!;
      const a3: number = 3 * vertex;
      const ax: number = positions[a3]!;
      const ay: number = positions[a3 + 1]!;
      const az: number = positions[a3 + 2]!;
      const x: AutoMovieVector3Tuple = [
        probe[p0 + 3]! - ox,
        probe[p0 + 4]! - oy,
        probe[p0 + 5]! - oz,
      ];
      const y: AutoMovieVector3Tuple = [
        probe[p0 + 6]! - ox,
        probe[p0 + 7]! - oy,
        probe[p0 + 8]! - oz,
      ];
      const z: AutoMovieVector3Tuple = [
        probe[p0 + 9]! - ox,
        probe[p0 + 10]! - oy,
        probe[p0 + 11]! - oz,
      ];
      for (const end: number = vertex + root.count; vertex < end; ++vertex) {
        const v3: number = 3 * vertex;
        const place: AutoMovieVector3Tuple | null = AutoMovieGeometrySolidVector.solve3(
          x,
          y,
          z,
          [
            drawnPositions[v3]! - ox,
            drawnPositions[v3 + 1]! - oy,
            drawnPositions[v3 + 2]! - oz,
          ],
        );
        const normal: AutoMovieVector3Tuple | null = AutoMovieGeometrySolidVector.solve3(
          x,
          y,
          z,
          [drawnNormals[v3]!, drawnNormals[v3 + 1]!, drawnNormals[v3 + 2]!],
        );
        // Skin without a thickness has no way back to rest, so the hair adds nothing there.
        if (place === null || normal === null) {
          if (!lost.includes(name)) lost.push(name);
          continue;
        }
        const invSize: number = 1 / Math.hypot(normal[0], normal[1], normal[2]);
        let h0: number = ax + place[0] - positions[v3]!;
        let h1: number = ay + place[1] - positions[v3 + 1]!;
        let h2: number = az + place[2] - positions[v3 + 2]!;
        let f0: number = normal[0] * invSize - normals[v3]!;
        let f1: number = normal[1] * invSize - normals[v3 + 1]!;
        let f2: number = normal[2] * invSize - normals[v3 + 2]!;
        for (let p: number = 0; p < priorCount; ++p) {
          const entry: [IShape, number] = prior[p]!;
          const pShape: IShape = entry[0];
          const w: number = entry[1];
          h0 -= w * pShape.shift[v3]!;
          h1 -= w * pShape.shift[v3 + 1]!;
          h2 -= w * pShape.shift[v3 + 2]!;
          f0 -= w * pShape.turn[v3]!;
          f1 -= w * pShape.turn[v3 + 1]!;
          f2 -= w * pShape.turn[v3 + 2]!;
        }
        shift[v3] = h0;
        shift[v3 + 1] = h1;
        shift[v3 + 2] = h2;
        turn[v3] = f0;
        turn[v3 + 1] = f1;
        turn[v3 + 2] = f2;
      }
    }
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
    indices: Array.from({ length: points.length / 3 }, (
      _: unknown,
      k: number,
    ): number => k)
      .filter((k: number): boolean => k % 4 !== 3),
    skin: { ...skin, boneIndices, weights },
  };
}
