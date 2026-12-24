import type { AutoMovieGeometryRenderInventoryOperations } from "@automovie/geometry";
import type {
  IAutoMovieMesh,
  IAutoMovieMeshMorphTarget,
} from "@automovie/interface";

import type { AutoMovieExport } from "../../../export";
import type { IShapePiece } from "./IShapePiece";
import type { IShapeSupport } from "./IShapeSupport";
import { detachShapeMesh } from "./detachShapeMesh";
import { visitShapeRows } from "./visitShapeRows";

/** Scatter to local vertex order. Repeated master indices represent actual seam copies. */
export function copyShapePiece(
  piece: IShapePiece,
  frame: AutoMovieExport.IShapeFrame,
  buffers:
    | AutoMovieGeometryRenderInventoryOperations.IPreparedMeshBuffers
    | undefined,
  support: IShapeSupport | undefined,
): IAutoMovieMesh {
  const { mesh, vertices, rows } = piece;
  const length: number = vertices
    ? vertices.length * 3
    : frame.positions.length;
  const positions: number[] = new Array<number>(length);
  const normals: number[] = new Array<number>(length);
  const srcPositions: Float64Array | Float32Array = frame.positions;
  const srcNormals: Float64Array | Float32Array = frame.normals;
  if (vertices !== null) {
    for (let local: number = 0; local < vertices.length; ++local) {
      const dst: number = 3 * local;
      const src: number = 3 * vertices[local]!;
      positions[dst] = srcPositions[src]!;
      positions[dst + 1] = srcPositions[src + 1]!;
      positions[dst + 2] = srcPositions[src + 2]!;
      normals[dst] = srcNormals[src]!;
      normals[dst + 1] = srcNormals[src + 1]!;
      normals[dst + 2] = srcNormals[src + 2]!;
    }
  } else {
    for (let i: number = 0; i < length; ++i) {
      positions[i] = srcPositions[i]!;
      normals[i] = srcNormals[i]!;
    }
  }
  const targets: IAutoMovieMeshMorphTarget[] | undefined = mesh.targets?.map(
    (
      target: IAutoMovieMeshMorphTarget,
      slot: number,
    ): IAutoMovieMeshMorphTarget => {
      const delta: AutoMovieExport.IShapeDelta = frame.morphDeltas![slot]!;
      if (!vertices)
        return {
          ...target,
          indices: delta.indices ? new Uint32Array(delta.indices) : null,
          positions: new Float32Array(delta.positions),
          normals: delta.normals ? new Float32Array(delta.normals) : null,
        };
      const count: number = rows[slot]!;
      const result: IAutoMovieMeshMorphTarget = {
        ...target, indices: delta.indices ? new Uint32Array(count) : null,
        positions: new Float32Array(3 * count),
        normals: delta.normals ? new Float32Array(3 * count) : null,
      };
      if (!delta.indices)
        for (let local: number = 0; local < vertices.length; ++local)
          write(result, delta, local, vertices[local]!);
      return result;
    },
  );
  if (vertices && targets?.length) {
    // Reuse the checked counts as write cursors. All target storage is detached.
    rows.fill(0);
    visitShapeRows(
      vertices,
      frame.morphDeltas!,
      support,
      (slot: number, local: number, row: number): void => {
        const target: IAutoMovieMeshMorphTarget = targets[slot]!;
        const next: number = rows[slot]!++;
        target.indices![next] = local;
        write(target, frame.morphDeltas![slot]!, next, row);
      },
    );
  }
  return detachShapeMesh(mesh, buffers, {
    positions,
    normals,
    ...(targets ? { targets } : {}),
  });

  function write(
    target: IAutoMovieMeshMorphTarget,
    delta: AutoMovieExport.IShapeDelta,
    to: number,
    from: number,
  ): void {
    const dst: number = 3 * to;
    const src: number = 3 * from;
    const dstPos = target.positions;
    const srcPos = delta.positions;
    dstPos[dst] = srcPos[src]!;
    dstPos[dst + 1] = srcPos[src + 1]!;
    dstPos[dst + 2] = srcPos[src + 2]!;
    const dstNorm = target.normals;
    if (dstNorm !== null) {
      const srcNorm = delta.normals!;
      dstNorm[dst] = srcNorm[src]!;
      dstNorm[dst + 1] = srcNorm[src + 1]!;
      dstNorm[dst + 2] = srcNorm[src + 2]!;
    }
  }
}
