import type { AutoMovieGeometryRenderInventoryOperations } from "@automovie/geometry";
import type {
  IAutoMovieMesh,
  IAutoMovieMeshMorphTarget,
} from "@automovie/interface";

import type { AutoMovieExport } from "../../../export";
import type { ISettledShapeFrame } from "./ISettledShapeFrame";
import type { IShapePiece } from "./IShapePiece";
import type { IShapeSupport } from "./IShapeSupport";
import { detachShapeMesh } from "./detachShapeMesh";
import { visitShapeRows } from "./visitShapeRows";

/** Scatter to local vertex order. Repeated master indices represent actual seam copies. */
export function copyShapePiece(
  piece: IShapePiece,
  frame: ISettledShapeFrame,
  buffers:
    | AutoMovieGeometryRenderInventoryOperations.IPreparedMeshBuffers
    | undefined,
  support: IShapeSupport | undefined,
): IAutoMovieMesh {
  const { mesh, vertices, rows } = piece;
  const length: number = vertices
    ? vertices.length * 3
    : frame.positions.length;
  const positions: number[] = gather(frame.positions);
  const normals: number[] | null = frame.normals && gather(frame.normals);
  const deltas: readonly AutoMovieExport.IShapeDelta[] = frame.morphDeltas;
  const targets: IAutoMovieMeshMorphTarget[] | undefined = !mesh.targets && !deltas.length ? undefined : deltas.map(
    (
      delta: AutoMovieExport.IShapeDelta,
      slot: number,
    ): IAutoMovieMeshMorphTarget => {
      const target: IAutoMovieMeshMorphTarget | undefined = piece.targets[slot];
      if (!vertices)
        return {
          ...target,
          name: delta.name,
          indices: delta.indices ? new Uint32Array(delta.indices) : null,
          positions: new Float32Array(delta.positions),
          normals: delta.normals ? new Float32Array(delta.normals) : null,
        };
      const count: number = rows[slot]!;
      const result: IAutoMovieMeshMorphTarget = {
        ...target, name: delta.name, indices: delta.indices ? new Uint32Array(count) : null,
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
      deltas,
      support,
      (slot: number, local: number, row: number): void => {
        const target: IAutoMovieMeshMorphTarget = targets[slot]!;
        const next: number = rows[slot]!++;
        target.indices![next] = local;
        write(target, deltas[slot]!, next, row);
      },
    );
  }
  return detachShapeMesh(mesh, buffers, {
    positions,
    normals,
    ...(targets ? { targets } : {}),
  });

  /** The triples of the master in the order of the part. */
  function gather(source: Float64Array): number[] {
    const result: number[] = new Array<number>(length);
    if (vertices === null)
      for (let i: number = 0; i < length; ++i) result[i] = source[i]!;
    else
      for (let local: number = 0; local < vertices.length; ++local) {
        const dst: number = 3 * local;
        const src: number = 3 * vertices[local]!;
        result[dst] = source[src]!;
        result[dst + 1] = source[src + 1]!;
        result[dst + 2] = source[src + 2]!;
      }
    return result;
  }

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
