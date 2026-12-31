import { AutoMovieGeometryMeshCrossingQuery } from "@automovie/geometry";
import type { IAutoMovieConstructionDiagnostic, IAutoMovieMeshCrossing } from "@automovie/interface";

import type { IHumanSurface } from "./IHumanSurface";

type Mesh = Pick<IHumanSurface, "positions" | "indices" | "parts" | "owners" | "boundaries" | "pairedLipMargins">;

/**
 * Check the sealed physical rows before registration or display separates
 * the owners. The complete drawing supplies its pre-seal hierarchy. The
 * indices are unchanged, so only the boxes need refitting to the new points.
 * An isolated head or neck has no shared contour and supplies its own rows.
 *
 * Keep strict crossings distinct from intended contact. The drawing's
 * accuracy is a length, not a tolerance on barycentric coordinates.
 */
export function inspectHumanSeal(
  surface: Mesh, inspect?: inspectHumanSeal.Measure,
): IAutoMovieConstructionDiagnostic[] {
  const { positions, indices, parts, owners, boundaries } = surface;
  if (!inspect && surface.pairedLipMargins)
    throw new RangeError("The complete sealed surface lost its pre-seal clearance query.");
  let crossings: readonly IAutoMovieMeshCrossing[];
  try {
    if (!inspect) {
      const count = positions.length / 3;
      inspect = AutoMovieGeometryMeshCrossingQuery.prepareSelf({
        positions: Array.from(positions), indices: Array.from(indices), normals: null, uvs: null, skin: null,
        physicalVertices: {
          sources: [{ domain: "construction", id: 0, count }],
          vertices: Array.from({ length: count }, (_, i) => i),
        },
      });
    }
    crossings = inspect(positions).crossings;
  } catch (error) {
    if (!(error instanceof Error)) throw error;
    throw new RangeError(`Cannot inspect the sealed skin: ${error.message}`, { cause: error });
  }
  if (!crossings.length) return [];

  // A web takes its dominant shaft's owner after contouring. Keep the
  // physical path as well, including both paths at a shared endpoint.
  const paths = new Map<number, string[]>();
  for (const [name, ids] of Object.entries(boundaries ?? {}))
    for (const id of ids) {
      const names = paths.get(id);
      if (names) names.push(name);
      else paths.set(id, [name]);
    }
  const corner = (i: number) => {
    const v = indices[i]!;
    const names = paths.get(v);
    return `${parts[owners[v]!]}[${v}]${names ? " on " + names.join("/") : ""}`;
  };
  const face = (t: number) => `${t} (${corner(3 * t)}, ${corner(3 * t + 1)}, ${corner(3 * t + 2)})`;
  return [{
    node: "skin",
    contract: "nonadjacent skin triangles stay clear after lip sealing",
    detail: `${crossings.length} strict crossings or coplanar overlaps: ${crossings.map(
      ({ triangle, other, coplanar }) => `${face(triangle)} ${coplanar ? "overlaps" : "pierces"} ${face(other)}`,
    ).join(", ")}.`,
  }];
}

export namespace inspectHumanSeal {
  /** One body's topology throughout the seal, never retained between builds. */
  export type Measure = ReturnType<typeof AutoMovieGeometryMeshCrossingQuery.prepareSelf>;
}
