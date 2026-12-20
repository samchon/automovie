import type { AutoMovieVector2Tuple } from "@automovie/interface";

import type { ISolidMeshPlanSortedVertices } from "./ISolidMeshPlanSortedVertices";

/**
 * Sort every chart vertex by `u`, then ID.
 *
 * Null when an ID is not an integer in `[0, 2^31)`, which `Int32Array` cannot
 * hold.
 */
export function solidMeshPlanSortVertices(
  vertices: ReadonlyMap<number, Readonly<AutoMovieVector2Tuple>>,
): ISolidMeshPlanSortedVertices | null {
  const entries: [number, Readonly<AutoMovieVector2Tuple>][] = [...vertices];
  for (let i: number = 0; i < entries.length; ++i) {
    const id: number = entries[i]![0];
    if (!Number.isInteger(id) || id < 0 || id > 0x7fffffff) return null;
  }
  entries.sort(
    (
      x: [number, Readonly<AutoMovieVector2Tuple>],
      y: [number, Readonly<AutoMovieVector2Tuple>],
    ): number => {
      const diff: number = x[1][0] - y[1][0];
      return diff !== 0 ? diff : x[0] - y[0];
    },
  );
  const ids: Int32Array = new Int32Array(entries.length);
  const u: Float64Array = new Float64Array(entries.length);
  const v: Float64Array = new Float64Array(entries.length);
  for (let i: number = 0; i < entries.length; ++i) {
    ids[i] = entries[i]![0];
    u[i] = entries[i]![1][0];
    v[i] = entries[i]![1][1];
  }
  return { ids, u, v };
}
