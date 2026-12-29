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
 * @param members Ordered region members shared with tissue measurement.
 * @returns One vertex for each region of the pair, or `null` where they met nowhere.
 */
export function placeHumanPress(
  pair: AutoMovieGeometryMeshInspectionOperations.IRegionContactPair,
  positions: ArrayLike<number>,
  surface: Pick<AutoMovieGeometryMeshInspectionOperations.IMeshRegionContact, "regions" | "indices">,
  vertexRegions: ArrayLike<number>,
  members?: (region: number) => readonly number[],
): readonly [number, number] | null {
  const [first, second] = pair.pockets ?? [null, null];
  if (first === null && second === null) {
    if (!pair.witness) return null;
    const a = representative(pair.witness.triangle);
    const b = representative(pair.witness.other);
    if (!a || !b) return null;
    if (a.region === pair.regions[0] && b.region === pair.regions[1])
      return [a.vertex, b.vertex];
    if (b.region === pair.regions[0] && a.region === pair.regions[1])
      return [b.vertex, a.vertex];
    return null;
  }
  if (second === null || (first !== null && first.depth >= second.depth)) {
    const vertex: number = first!.vertex;
    return [vertex, nearest(vertex, pair.regions[1])];
  }
  return [nearest(second.vertex, pair.regions[0]), second.vertex];

  // Geometry orders the pair by region but the witness by triangle.
  // Follow its majority rule, with the first corner breaking a three-way
  // tie. Among matching corners use the lowest vertex across cyclic orders.
  function representative(
    face: number,
  ): { region: string; vertex: number } | null {
    const i = 3 * face;
    const a = surface.indices[i]!;
    const b = surface.indices[i + 1]!;
    const c = surface.indices[i + 2]!;
    const owner = vertexRegions[b] === vertexRegions[c]
      ? vertexRegions[b]!
      : vertexRegions[a]!;
    const region = surface.regions[owner];
    if (region === undefined) return null;
    let vertex = vertexRegions[a] === owner ? a : b;
    if (vertexRegions[b] === owner) vertex = Math.min(vertex, b);
    if (vertexRegions[c] === owner) vertex = Math.min(vertex, c);
    return { region, vertex };
  }

  /** The vertex of a region nearest to another vertex, the lowest of equal ones. */
  function nearest(to: number, region: string): number {
    const number: number = surface.regions.indexOf(region);
    let best: number = to;
    let least: number = Infinity;
    const vertices = members?.(number);
    const count = vertices?.length ?? vertexRegions.length;
    for (let i = 0; i < count; ++i) {
      const v = vertices ? vertices[i]! : i;
      if (v === to || (!vertices && vertexRegions[v] !== number)) continue;
      let square: number = 0;
      for (let axis: number = 0; axis < 3; ++axis) {
        const way: number = positions[3 * v +
          axis]! -
          positions[3 * to +
          axis]!;
        square += way * way;
      }
      if (square < least) [best, least] = [v, square];
    }
    return best;
  }
}
