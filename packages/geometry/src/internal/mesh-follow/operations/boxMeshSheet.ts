import type { IAutoMovieMeshQueryHierarchy } from "@automovie/interface";

import { boxMeshFace } from "../../../skinning/boxMeshFace";
import { buildMeshQueryHierarchy } from "../../mesh-query-hierarchy/buildMeshQueryHierarchy";
import type { IMeshSheet } from "../IMeshSheet";
import type { IMeshSheetEntry } from "../IMeshSheetEntry";

/** Sort the faces of a sheet into boxes. */
export function boxMeshSheet(
  { indices }: Pick<IMeshSheet, "indices">,
  positions: ArrayLike<number>,
): IAutoMovieMeshQueryHierarchy<boxMeshSheet.IEntry> {
  const count: number = indices.length / 3;
  const entries: boxMeshSheet.IEntry[] = new Array<boxMeshSheet.IEntry>(
    count,
  );
  for (let face: number = 0; face < count; ++face)
    entries[face] = boxMeshFace(indices, positions, face);
  return buildMeshQueryHierarchy(entries);
}
export namespace boxMeshSheet {
  export type IEntry = IMeshSheetEntry;
}
