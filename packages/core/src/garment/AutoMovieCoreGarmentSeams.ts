import type {
  IAutoMovieGarmentPattern,
  IAutoMovieGarmentSeam,
  IAutoMovieGarmentTopology,
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import { garmentSeams } from "../internal/garment-seams/garmentSeams";
import type { ISoftTetherEdge } from "../internal/soft-body-tethers/ISoftTetherEdge";
import { shortestSoftTethers } from "../internal/soft-body-tethers/shortestSoftTethers";

export namespace AutoMovieCoreGarmentSeams {
  /**
   * Shortest sewn surface paths to prescribed particles. Each link is a
   * structural edge in the stitched chart, measured before placement.
   * A free component without support has infinite distance and root -1.
   */
  export function tethers(
    count: number,
    links: readonly { a: number; b: number; rest: number; bend: boolean }[],
    held: (particle: number) => boolean,
  ): { root: Int32Array; distance: Float64Array } {
    const edges: ISoftTetherEdge[][] = Array.from({ length: count }, () => []);
    for (const { a, b, rest, bend } of links) {
      if (bend) continue;
      if (!edges[a] || !edges[b] || !(rest > 0 && Number.isFinite(rest)))
        throw new RangeError("Expected physical endpoints and a positive rest length.");
      edges[a]!.push({ other: b, rest });
      edges[b]!.push({ other: a, rest });
    }
    return shortestSoftTethers(edges, held);
  }

  /**
   * Sew validated counterclockwise panels at the supplied kg/m².
   *
   * Every edge must be completely sewn or named as an opening.
   * Reports input, seam and coverage faults in declaration order before
   * triangulation and physical incidence checks. Each dart's legs are sewn
   * together, as a stitch named after its panel, edge and place in the panel.
   * The cloth between them leaves the surface and keeps its mass on the legs.
   *
   * @param spacing Largest distance between neighbouring outline vertices.
   *   Inner edges reach up to 1.43 times as far. Absent keeps only the vertices
   *   that the outlines and seams need.
   */
  export function compile(
    pattern: IAutoMovieGarmentPattern,
    seams: readonly IAutoMovieGarmentSeam[],
    density: number = 1,
    spacing?: number,
  ): IAutoMovieResult<IAutoMovieGarmentTopology, IAutoMovieGeometryError, null> {
    return garmentSeams(pattern, seams, density, spacing);
  }
}
