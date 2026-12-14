import type { IAutoMovieMeshDefect } from "@automovie/interface";

/*
 * The defect class of an edge from its incidence, or null when it is sound.
 * Parameter uses: Triangles using the edge, at least one.
 * Parameter forward: How many of them traverse it from the lower welded id to the
 * higher.
 * Returns: `open` for one use, `non-manifold` for more than two, `inconsistent`
 * for two in the same direction, null for two in opposite directions.
 */
export function edgeKindOf(
  uses: number,
  forward: number,
): IAutoMovieMeshDefect.Kind | null {
  if (uses === 1) return "open";
  if (uses > 2) return "non-manifold";
  return forward === 1 ? null : "inconsistent";
}
