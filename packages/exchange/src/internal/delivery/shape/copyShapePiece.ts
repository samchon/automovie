import type {
  IAutoMovieMesh,
  IAutoMovieMeshMorphTarget,
} from "@automovie/interface";

import type { AutoMovieExport } from "../../../export";
import type { IShapeBuffers } from "./IShapeBuffers";
import type { IShapePiece } from "./IShapePiece";
import type { IShapeSupport } from "./IShapeSupport";
import { detachShapeMesh } from "./detachShapeMesh";
import { visitShapeRows } from "./visitShapeRows";

/** Scatter to local vertex order. Repeated master indices represent actual seam copies. */
export function copyShapePiece(
  piece: IShapePiece,
  frame: AutoMovieExport.IShapeFrame,
  buffers: IShapeBuffers | undefined,
  support: IShapeSupport | undefined,
): IAutoMovieMesh {
  const { mesh, vertices, rows } = piece;
  const length: number = vertices
    ? vertices.length * 3
    : frame.positions.length;
  const positions: number[] = new Array<number>(length);
  const normals: number[] = new Array<number>(length);
  for (let local: number = 0; local < length / 3; ++local) {
    const master: number = vertices?.[local] ?? local;
    for (let axis: number = 0; axis < 3; ++axis) {
      positions[3 * local + axis] = frame.positions[3 * master + axis]!;
      normals[3 * local + axis] = frame.normals[3 * master + axis]!;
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
  return detachShapeMesh(mesh, buffers, positions, normals, targets);

  function write(
    target: IAutoMovieMeshMorphTarget,
    delta: AutoMovieExport.IShapeDelta,
    to: number,
    from: number,
  ): void {
    for (let axis: number = 0; axis < 3; ++axis) {
      target.positions[3 * to + axis] = delta.positions[3 * from + axis]!;
      if (target.normals)
        target.normals[3 * to +
        axis] = delta.normals![3 * from +
        axis]!;
    }
  }
}
