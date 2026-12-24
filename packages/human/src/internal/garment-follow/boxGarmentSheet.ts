import { AutoMovieGeometryMeshQueryHierarchyOperations } from "@automovie/geometry";
import type { IAutoMovieMeshQueryHierarchy } from "@automovie/interface";

import type { IGarmentSheet } from "./IGarmentSheet";

const { buildMeshQueryHierarchy } = AutoMovieGeometryMeshQueryHierarchyOperations;

/** Sort the faces of a sheet into boxes. */
export function boxGarmentSheet(
  { indices }: IGarmentSheet, positions: ArrayLike<number>,
): IAutoMovieMeshQueryHierarchy<boxGarmentSheet.IEntry> {
  return buildMeshQueryHierarchy(
    Array.from({ length: indices.length / 3 }, (_, face) =>
      boxGarmentSheet.face(indices, positions, face),
    ),
  );
}
export namespace boxGarmentSheet {
  export interface IEntry extends IAutoMovieMeshQueryHierarchy.IEntry {
    readonly face: number;
  }

  /** Box one face. */
  export function face(
    indices: ArrayLike<number>,
    positions: ArrayLike<number>,
    face: number,
  ): IEntry {
    const rows: number[] = [
      indices[3 * face]!,
      indices[3 * face + 1]!,
      indices[3 * face + 2]!,
    ];
    const low: number[] = [0, 1, 2].map((axis) =>
      Math.min(...rows.map((row) => positions[3 * row + axis]!)),
    );
    const high: number[] = [0, 1, 2].map((axis) =>
      Math.max(...rows.map((row) => positions[3 * row + axis]!)),
    );
    return {
      face,
      low,
      high,
      centre: low.map((value, axis) => (value + high[axis]!) / 2),
    };
  }
}
