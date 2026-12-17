import type {
  IAutoMovieHumanPreparedSkin,
  IAutoMovieHumanSegmentFrame,
  IAutoMovieConstructionRealization as Realization,
} from "@automovie/interface";

import type { IHumanContactSource } from "../self-contact/IHumanContactSource";
import type { IHumanContactTrace } from "../self-contact/IHumanContactTrace";
import type { IPrepareHumanSkinOptions } from "../skin-rig/IPrepareHumanSkinOptions";
import { readPreparedMeshBuffers } from "../skin-rig/archive/readPreparedMeshBuffers";
import { prepareHumanSkin } from "../skin-rig/prepareHumanSkin";

/**
 * Bind a cold inspection to the mesh and directed reader delivered together
 * by Core's onMesh. Hold that immutable publication until inspection ends.
 * The reader and its invocation identity never enter the prepared archive.
 */
export function prepareHumanSkinInspection(
  input: Realization.IMesh,
  read: Realization.ITriangleReader,
  frames: ReadonlyMap<string, IAutoMovieHumanSegmentFrame>,
  options: IPrepareHumanSkinOptions,
): IHumanContactSource {
  let mesh: Realization.IMesh | undefined = input;
  let reader: Realization.ITriangleReader | undefined = read;
  let remap: Int32Array | null = null;
  const prepared: IAutoMovieHumanPreparedSkin = prepareHumanSkin(
    input,
    frames,
    options,
    (rows: Int32Array | null): void => {
      remap = rows;
    },
  );
  const indices: ArrayLike<number> | null =
    readPreparedMeshBuffers(prepared.bodyMesh)?.indices ??
      prepared.bodyMesh.indices;
  return {
    prepared,
    release(): void {
      mesh = undefined;
      reader = undefined;
      remap = null;
    },
    body(ordinal: number): IHumanContactTrace["producer"] {
      if (mesh === undefined || reader === undefined || indices === null)
        return { kind: "unknown" };
      const result: ReturnType<Realization.ITriangleReader> = reader(ordinal);
      if (!result.success) return { kind: "unknown" };
      const rows: readonly Realization.IVertex[] = result.value;
      for (let corner: number = 0; corner < 3; ++corner) {
        const row: Realization.IVertex = rows[corner]!;
        const offset: number = 3 * ordinal + corner;
        const retained: number = indices[offset]!;
        if (row.generation !== rows[0]!.generation ||
          row.raw !== mesh.indices[offset] ||
          (remap === null ? row.raw : remap[row.raw]) !== retained ||
          row.owner !== prepared.coordinates[3 * retained] ||
          row.owner !== mesh.coordinates[3 * row.raw] ||
          row.chart[0] !== mesh.coordinates[3 * row.raw + 1] ||
          row.chart[1] !== mesh.coordinates[3 * row.raw + 2])
          return { kind: "unknown" };
        for (let axis: number = 0; axis < 3; ++axis)
          if (row.position[axis] !== mesh.positions[3 * row.raw + axis])
            return { kind: "unknown" };
      }
      if (
        rows.some((row: Realization.IVertex): boolean => row.declaration === null)
      )
        return { kind: "unknown" };
      if (rows.some((row: Realization.IVertex): boolean =>
        row.declaration !== rows[0]!.declaration || row.face !== rows[0]!.face))
        return { kind: "ambiguous" };
      return { kind: "bound", rows };
    },
  };
}
