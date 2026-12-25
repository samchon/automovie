import type { AutoMovieGeometryMeshInspectionOperations } from "@automovie/geometry";

/**
 * Find the vertex of each region at which a pair of regions is pressed deepest.
 *
 * The deeper pocket gives one of them, and the other region's nearest vertex the other. A region
 * that crosses itself, or one without a vertex inside the other, is read where the pair met first.
 *
 * Calculated: one distance for each vertex of the other region.
 *
 * @param pair The measured pair.
 * @param positions Posed places, `[x, y, z, ...]`, metres.
 * @param surface The regions of the measured surface.
 * @param vertexRegions The region of each vertex.
 * @returns One vertex for each region of the pair, or `null` where they met nowhere.
 */
export function placeHumanPress(
  pair: AutoMovieGeometryMeshInspectionOperations.IRegionContactPair,
  positions: ArrayLike<number>,
  surface: Pick<AutoMovieGeometryMeshInspectionOperations.IMeshRegionContact, "regions" | "indices">,
  vertexRegions: ArrayLike<number>,
): readonly [number, number] | null {
  const [first, second] = pair.pockets ?? [null, null];
  if (first === null && second === null)
    return pair.witness === undefined
      ? null
      : [surface.indices[3 * pair.witness.triangle]!, surface.indices[3 * pair.witness.other]!];
  if (second === null || (first !== null && first.depth >= second.depth)) {
    const vertex: number = first!.vertex;
    return [vertex, nearest(vertex, pair.regions[1])];
  }
  return [nearest(second.vertex, pair.regions[0]), second.vertex];

  /** The vertex of a region nearest to another vertex, the lowest of equal ones. */
  function nearest(to: number, region: string): number {
    const number: number = surface.regions.indexOf(region);
    let best: number = to;
    let least: number = Infinity;
    for (let v: number = 0; v < vertexRegions.length; ++v) {
      if (vertexRegions[v] !== number || v === to) continue;
      let square: number = 0;
      for (let axis: number = 0; axis < 3; ++axis) {
        const way: number = positions[3 * v + axis]! - positions[3 * to + axis]!;
        square += way * way;
      }
      if (square < least) [best, least] = [v, square];
    }
    return best;
  }
}
