import type { AutoMovieHumanoidBone } from "@automovie/interface";

import { AutoMovieGeometryKinematicsOperations as SharedKinematics } from "../../../operations/AutoMovieGeometryKinematicsOperations";
type IPoseCompositionTables = SharedKinematics.IPoseCompositionTables;
import type { IPoseFrameSelection } from "./IPoseFrameSelection";

/** Bind an ancestor closure to consecutive frame and articulation slots. */
export function selectPoseFrameTables(
  source: IPoseCompositionTables,
  rows: readonly number[],
): IPoseFrameSelection {
  const count: number = rows.length;
  const slots: Int32Array = new Int32Array(source.count);
  const tables: IPoseCompositionTables = {
    count,
    names: rows.map((row: number): AutoMovieHumanoidBone => source.names[row]!),
    parents: new Int32Array(count),
    rests: new Float64Array(4 * count),
    offsets: new Float64Array(3 * count),
  };
  for (let slot: number = 0; slot < count; ++slot) {
    const row: number = rows[slot]!;
    slots[row] = slot;
    const parent: number = source.parents[row]!;
    tables.parents[slot] = parent < 0 ? -1 : slots[parent]!;
    for (let axis: number = 0; axis < 4; ++axis)
      tables.rests[4 * slot + axis] = source.rests[4 * row + axis]!;
    for (let axis: number = 0; axis < 3; ++axis)
      tables.offsets[3 * slot + axis] = source.offsets[3 * row + axis]!;
  }
  return { tables, slots };
}
