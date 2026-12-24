import {
  AutoMovieGeometryRenderInventoryOperations,
  AutoMovieGeometryText,
} from "@automovie/geometry";
import type {
  IAutoMovieMesh,
  IAutoMovieMeshMorphTarget,
  IAutoMovieModel,
} from "@automovie/interface";

import type { IMorphPartition } from "../morph-layout/IMorphPartition";
import { movesVertex } from "../morph-layout/movesVertex";
import { partitionMorphs } from "../morph-layout/partitionMorphs";
import { planMorphTextures } from "../morph-layout/planMorphTextures";
import type { IMeasureRenderMorphsProps } from "./IMeasureRenderMorphsProps";
import type { IMeasureRenderMorphsResult } from "./IMeasureRenderMorphsResult";

/**
 * Measure the textures and bytes that the morph targets of every drawn model
 * hold on the device, from the plan by which the renderer allocates them.
 *
 * A skin draws its targets on one piece per region. A worn material keeps one
 * mesh and gives each corner of a triangle its own vertex. Every other mesh is
 * drawn whole. A model without targets emits no rows.
 */
export function measureRenderMorphs(
  { byId, drawnModels, add }: IMeasureRenderMorphsProps,
): IMeasureRenderMorphsResult {
  let totalTextures: number = 0;
  let totalBytes: number = 0;
  for (
    const id of
    [...drawnModels].sort(AutoMovieGeometryText.compareCodeUnits)
  ) {
    const model: IAutoMovieModel = byId.get(id)!;
    let textures: number = 0;
    let bytes: number = 0;
    for (const part of model.parts) {
      if (part.geometry.type !== "mesh") continue;
      const mesh: IAutoMovieMesh = part.geometry.mesh;
      const targets: readonly IAutoMovieMeshMorphTarget[] = mesh.targets ?? [];
      if (targets.length === 0) continue;
      const buffers: AutoMovieGeometryRenderInventoryOperations.IPreparedMeshBuffers | undefined =
        AutoMovieGeometryRenderInventoryOperations.readPreparedMeshBuffers(
          mesh,
        );
      const vertices: number = (buffers?.positions ??
        mesh.positions).length /
        3;
      const indices: ArrayLike<number> | null = buffers?.indices !== undefined
        ? buffers.indices
        : mesh.indices;
      const worn: boolean = model.materials.find((item): boolean => item.id === part.material)?.wear !==
        undefined;
      const pieces: IMeasureRenderMorphsResult[] = indices === null || (!worn && (part.attachedBone !== null || mesh.skin === null))
        ? [measurePiece(vertices, vertices, null, targets)]
        : worn
          ? [
              measurePiece(
                vertices,
                indices.length,
                countUses(vertices, indices),
                targets,
              ),
            ]
          : measureRegions(mesh, vertices, indices, targets);
      for (const piece of pieces) {
        textures += piece.textures;
        bytes += piece.bytes;
      }
    }
    if (bytes === 0) continue;
    add(
      `model:${id}`,
      `models["${id}"].morphs`,
      "textures",
      textures,
      "runtime",
    );
    add(
      `model:${id}`,
      `models["${id}"].morphs`,
      "textureBytes",
      bytes,
      "runtime",
    );
    totalTextures += textures;
    totalBytes += bytes;
  }
  return { textures: totalTextures, bytes: totalBytes };
}

/** How many triangle corners use each vertex. */
function countUses(vertices: number, indices: ArrayLike<number>): Uint32Array {
  const uses: Uint32Array = new Uint32Array(vertices);
  for (let i: number = 0; i < indices.length; ++i)
    uses[indices[i]!] = uses[indices[i]!]! + 1;
  return uses;
}

function measureRegions(
  mesh: IAutoMovieMesh,
  vertices: number,
  indices: ArrayLike<number>,
  targets: readonly IAutoMovieMeshMorphTarget[],
): IMeasureRenderMorphsResult[] {
  const { regions, order, start }: IMorphPartition = partitionMorphs(
    mesh,
    vertices,
    indices,
    targets,
  );
  const pieces: number[] = Array.from({ length: start.length - 1 }, (
    _,
    piece,
  ): number => piece)
    .filter((piece): boolean => start[piece] !== start[piece + 1]);
  if (pieces.length <= 1)
    return [measurePiece(vertices, vertices, null, targets)];
  const drawn: Uint32Array = new Uint32Array(vertices);
  const results: IMeasureRenderMorphsResult[] = [];
  for (const piece of pieces) {
    const region: readonly number[] | undefined = regions[(piece %
      (regions.length +
      1)) -
      1];
    if (region === undefined) continue;
    drawn.fill(0);
    let kept: number = 0;
    for (let at: number = start[piece]!; at < start[piece + 1]!; ++at)
      for (let k: number = 0; k < 3; ++k) {
        const v: number = indices[3 * order[at]! + k]!;
        if (drawn[v] === 0) ++kept;
        drawn[v] = 1;
      }
    // A sparse target without an entry on this piece is left out of it.
    const own: IAutoMovieMeshMorphTarget[] = region.map((
      t,
    ): IAutoMovieMeshMorphTarget => targets[t]!)
      .filter(({ indices: listed }): boolean => !listed || Array.from(listed).some((
        v,
      ): boolean => drawn[v] !== 0));
    if (own.length > 0) results.push(measurePiece(vertices, kept, drawn, own));
  }
  return results;
}

/** Price one piece. `copies` counts how often it draws each vertex, null for once each. */
function measurePiece(
  vertices: number,
  drawn: number,
  copies: Uint32Array | null,
  targets: readonly IAutoMovieMeshMorphTarget[],
): IMeasureRenderMorphsResult {
  let positions: number = 0;
  let normals: number = 0;
  for (const target of targets) {
    const listed: ArrayLike<number> | null = target.indices ?? null;
    const count: number = listed?.length ?? vertices;
    for (let k: number = 0; k < count; ++k) {
      const times: number = copies === null
        ? 1
        : copies[listed === null ? k : listed[k]!]!;
      if (times === 0) continue;
      if (movesVertex(target.positions, k)) positions += times;
      if (movesVertex(target.normals, k)) normals += times;
    }
  }
  const textures: ReturnType<typeof planMorphTextures> = planMorphTextures({
    vertices: drawn,
    targets: targets.length,
    positions,
    normals,
  });
  return {
    textures: textures.length,
    bytes: textures.reduce(
      (sum, { width, height, layers, texelBytes }): number => sum + width * height * layers * texelBytes,
      0,
    ),
  };
}
