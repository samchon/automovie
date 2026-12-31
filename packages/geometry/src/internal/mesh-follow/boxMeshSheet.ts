import type { IAutoMovieMeshQueryHierarchy } from "@automovie/interface";

import { buildMeshQueryHierarchy } from "../mesh-query-hierarchy/buildMeshQueryHierarchy";
import type { IMeshSheet } from "./IMeshSheet";
import type { IMeshSheetEntry } from "./IMeshSheetEntry";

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
    entries[face] = boxMeshSheet.face(indices, positions, face);
  return buildMeshQueryHierarchy(entries);
}
export namespace boxMeshSheet {
  export type IEntry = IMeshSheetEntry;

  /** Box one face without intermediate array allocations. */
  export function face(
    indices: ArrayLike<number>,
    positions: ArrayLike<number>,
    face: number,
  ): IEntry {
    const base: number = 3 * face;
    const a: number = 3 * indices[base]!;
    const b: number = 3 * indices[base + 1]!;
    const c: number = 3 * indices[base + 2]!;
    const ax: number = positions[a]!;
    const ay: number = positions[a + 1]!;
    const az: number = positions[a + 2]!;
    const bx: number = positions[b]!;
    const by: number = positions[b + 1]!;
    const bz: number = positions[b + 2]!;
    const cx: number = positions[c]!;
    const cy: number = positions[c + 1]!;
    const cz: number = positions[c + 2]!;
    const lx: number = ax < bx ? (ax < cx ? ax : cx) : bx < cx ? bx : cx;
    const ly: number = ay < by ? (ay < cy ? ay : cy) : by < cy ? by : cy;
    const lz: number = az < bz ? (az < cz ? az : cz) : bz < cz ? bz : cz;
    const hx: number = ax > bx ? (ax > cx ? ax : cx) : bx > cx ? bx : cx;
    const hy: number = ay > by ? (ay > cy ? ay : cy) : by > cy ? by : cy;
    const hz: number = az > bz ? (az > cz ? az : cz) : bz > cz ? bz : cz;
    return {
      face,
      low: [lx, ly, lz],
      high: [hx, hy, hz],
      centre: [(lx + hx) / 2, (ly + hy) / 2, (lz + hz) / 2],
    };
  }
}
