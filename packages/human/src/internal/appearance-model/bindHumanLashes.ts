import type {
  IAutoMovieMesh,
  IAutoMovieMeshMorphTarget,
  IAutoMovieMeshSkin,
} from "@automovie/interface";

import type { IHumanLashMesh } from "../eyelashes/IHumanLashMesh";
import type { IHumanLashSet } from "../eyelashes/IHumanLashSet";
import { prepareHumanLashMesh } from "../eyelashes/prepareHumanLashMesh";
import { readPreparedMeshBuffers } from "../skin-rig/archive/readPreparedMeshBuffers";
import type { IHumanLashPart } from "./IHumanLashPart";

/**
 * Bind one side's lashes to the body's own joints and shapes.
 *
 * Port of `charbaby` at 047e164d (MIT License, Copyright (c) 2026 charbaby
 * contributors), `blender/lid_attachments.py`:
 * - `Rim.sample` reads any per-vertex skin data at a root by its edge's two
 *   weights. Joint weights are read this way, so a whole shaft takes one
 *   binding, its root's.
 * - `bind_section` places each lash on the rest skin and again on the skin
 *   each body shape alone would give, root and frame together, and stores the
 *   difference as a displacement from rest.
 * - `write_attachment` names each shape after the body's and leaves out one
 *   that moves nothing. Its 1e-5 m threshold and its smoothing of neighbouring
 *   cards are not taken: these roots are single hairs on the exact edge, and a
 *   shape is left out only if every lash stays where it was.
 *
 * A shape keeps the body's driver, so corrective, expression and bone motion
 * reach skin and lash through the same weights.
 *
 * @param body Prepared skinned body the set is bound to.
 * @param set Lashes of one side.
 * @throws {Error} If the body has no skin.
 */
export function bindHumanLashes(
  body: IAutoMovieMesh,
  set: IHumanLashSet,
): IHumanLashPart {
  const skin: IAutoMovieMeshSkin | null = body.skin;
  if (skin === null) throw new Error("Lashes need a skinned body.");
  const current: Float64Array = Float64Array.from(
    readPreparedMeshBuffers(body)?.positions ?? body.positions,
  );
  const draw: IHumanLashMesh = prepareHumanLashMesh(set, "tube");
  draw.write(set.sample(current));
  const positions: Float32Array = draw.positions.slice();
  const normals: Float32Array = draw.normals.slice();
  const vertices: number = positions.length / 3;

  const stride: 4 | 8 = skin.influences ?? 4;
  const boneIndices: Uint16Array = new Uint16Array(stride * vertices);
  const weights: Float32Array = new Float32Array(stride * vertices);
  const perLash: number = vertices / set.count;
  let dropped: number = 0;
  let lash: number = 0;
  for (const row of set.rows)
    for (const root of row.roots) {
      const shares: Map<number, number> = new Map();
      for (const [vertex, share] of [
        [root.edge[1], 1 - root.weight], [root.edge[2], root.weight],
      ] as const)
        for (let k: number = stride * vertex; k < stride * (vertex + 1); ++k) {
          const weight: number = share * skin.weights[k]!;
          if (weight > 0)
            shares.set(skin.boneIndices[k]!, (shares.get(skin.boneIndices[k]!) ?? 0) + weight);
        }
      const order: [number, number][] = [...shares].sort(
        (a: [number, number], b: [number, number]): number => b[1] - a[1] || a[0] - b[0],
      );
      const kept: [number, number][] = order.slice(0, stride);
      const total: number = kept.reduce(
        (sum: number, [, weight]: [number, number]): number => sum + weight,
        0,
      );
      dropped = Math.max(dropped, 1 - total);
      for (
        let vertex: number = perLash *
        lash;
        vertex < perLash * (lash +
        1);
        ++vertex
      )
        kept.forEach((
          [joint, weight]: [number, number],
          slot: number,
        ): void => {
          boneIndices[stride * vertex + slot] = joint;
          weights[stride * vertex + slot] = weight / total;
        });
      ++lash;
    }

  const owned: Set<number> = new Set(set.vertices);
  const targets: IAutoMovieMeshMorphTarget[] = [];
  for (const target of body.targets ?? []) {
    const touched: Map<number, number> = new Map();
    if (target.indices === null || target.indices === undefined)
      for (const vertex of set.vertices) touched.set(vertex, vertex);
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
    draw.write(set.sample(current));
    for (const [slot, value] of rest) current[slot] = value;
    const moved: number[] = [];
    for (let vertex: number = 0; vertex < vertices; ++vertex)
      if ([0, 1, 2].some((k: number): boolean =>
        draw.positions[3 * vertex + k] !== positions[3 * vertex + k] ||
        draw.normals[3 * vertex + k] !== normals[3 * vertex + k])) moved.push(vertex);
    if (moved.length === 0) continue;
    const shift: Float32Array = new Float32Array(3 * moved.length);
    const turn: Float32Array = new Float32Array(3 * moved.length);
    moved.forEach((vertex: number, row: number): void => {
      for (let k: number = 0; k < 3; ++k) {
        shift[3 * row + k] = draw.positions[3 * vertex + k]! - positions[3 * vertex + k]!;
        turn[3 * row + k] = draw.normals[3 * vertex + k]! - normals[3 * vertex + k]!;
      }
    });
    targets.push({
      name: target.name,
      indices: moved.length === vertices ? null : Uint32Array.from(moved),
      positions: shift,
      normals: turn,
      ...(target.driver === undefined ? {} : { driver: target.driver }),
    });
  }

  return {
    mesh: {
      positions: Array.from(positions),
      normals: Array.from(normals),
      uvs: Array.from(draw.uvs),
      indices: Array.from(draw.indices),
      skin: {
        ...(skin.influences === undefined ? {} : { influences: skin.influences }),
        joints: skin.joints,
        ...(skin.rollHelpers === undefined ? {} : { rollHelpers: skin.rollHelpers }),
        boneIndices,
        weights,
        ...(skin.method === undefined ? {} : { method: skin.method }),
      },
      ...(targets.length === 0 ? {} : { targets }),
    },
    dropped,
  };
}
