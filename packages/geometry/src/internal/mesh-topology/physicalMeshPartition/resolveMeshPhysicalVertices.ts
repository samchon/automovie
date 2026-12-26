import type {
  IAutoMovieMesh,
  IAutoMovieMeshPhysicalVertices,
  IAutoMovieResolvedPhysicalVertices,
  IAutoMovieWeldMeshVertices,
} from "@automovie/interface";

import { firstOccurrences } from "./firstOccurrences";
import { weldMeshVertices } from "./weldMeshVertices";

/**
 * Resolve actual source-point aliases, and the other vertices by position.
 * Source pairs are interned in first render occurrence order, independently
 * of ID magnitude or table order. A vertex known by position never shares an
 * identity with an explicit source point. The aliases of one source must stand
 * at one point, within the distance `weldMeshVertices` holds for one point.
 *
 * Omitted correspondence delegates exactly to position welding. Explicit
 * correspondence needs dense aligned arrays, finite XYZ, nonblank domains,
 * safe nonnegative IDs and resident source references. Malformed metadata or
 * separated aliases throw a named physicalVertices refusal; no fallback hides
 * the declaration. Unused and repeated valid source rows are harmless.
 * Returned arrays are owned. Geometry, indices, areas and intersections
 * remain their independent owners' obligations, not a promise of this
 * equivalence.
 */
export function resolveMeshPhysicalVertices(
  mesh: Pick<IAutoMovieMesh, "positions" | "physicalVertices">,
): IAutoMovieResolvedPhysicalVertices {
  const metadata: IAutoMovieMeshPhysicalVertices | undefined =
    mesh.physicalVertices;
  if (metadata === undefined) return weldMeshVertices(mesh.positions);
  function refuse(reason: string): never {
    throw new Error(`Mesh physicalVertices ${reason}.`);
  }
  if (mesh.positions.length % 3 !== 0) refuse("needs complete XYZ positions");
  if (metadata === null) refuse("needs source and vertex arrays");
  if (metadata.vertices.length !== mesh.positions.length / 3)
    refuse("needs one source reference or null per render vertex");
  const keys: string[] = [];
  for (const source of metadata.sources) {
    if (!Number.isSafeInteger(source.id) || source.id < 0)
      refuse("sources need nonnegative safe integer IDs");
    keys.push(`source:${JSON.stringify([source.domain, source.id])}`);
  }
  const coordinates: IAutoMovieWeldMeshVertices.IResult =
    weldMeshVertices(mesh.positions);
  const labels: string[] = [];
  const vertices: number[] = [];
  // The first source with each source's key, and each such source's cell and
  // identity; a vertex without a source takes its cell's identity.
  const first: number[] = firstOccurrences(keys);
  const sourceCells: (number | undefined)[] = [];
  const sourceIdentities: (number | undefined)[] = [];
  const cellIdentities: (number | undefined)[] = [];
  for (let vertex: number = 0; vertex < metadata.vertices.length; vertex++) {
    const reference: number | null = metadata.vertices[vertex];
    if (
      reference !== null &&
      (!Number.isInteger(reference) || reference < 0 || reference >= keys.length)
    )
      refuse(
        `vertices[${vertex}] must be null or a resident source reference`,
      );
    const cell: number = coordinates.vertices[vertex];
    const source: number = reference === null ? -1 : first[reference];
    if (source >= 0) {
      const previous: number | undefined = sourceCells[source];
      if (previous !== undefined && previous !== cell)
        refuse(
          `source ${keys[source]} aliases stand at different points`,
        );
      sourceCells[source] = cell;
    }
    const known: number | undefined =
      source < 0 ? cellIdentities[cell] : sourceIdentities[source];
    vertices.push(known ?? labels.length);
    if (known !== undefined) continue;
    if (source < 0) cellIdentities[cell] = labels.length;
    else sourceIdentities[source] = labels.length;
    labels.push(
      source < 0 ? `position:${coordinates.labels[cell]}` : keys[source],
    );
  }
  return { labels, vertices };
}
