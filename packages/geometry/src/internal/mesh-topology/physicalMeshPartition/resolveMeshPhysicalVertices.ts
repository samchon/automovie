import type {
  IAutoMovieMesh,
  IAutoMovieMeshPhysicalVertices,
  IAutoMovieResolvedPhysicalVertices,
  IAutoMovieWeldMeshVertices,
} from "@automovie/interface";

import type { IPhysicalSources } from "./IPhysicalSources";
import { preparePhysicalSources } from "./preparePhysicalSources";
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
 *
 * @param welded The current mesh's position weld when the caller also needs
 *   coordinate identities for collapsed faces. A label-free weld asks for
 *   explicit source labels only. The matcher compares position IDs directly.
 */
export function resolveMeshPhysicalVertices(
  mesh: Pick<IAutoMovieMesh, "positions" | "physicalVertices">,
  welded?: IAutoMovieWeldMeshVertices.IResult,
): IAutoMovieResolvedPhysicalVertices {
  const metadata: IAutoMovieMeshPhysicalVertices | undefined =
    mesh.physicalVertices;
  if (metadata === undefined) return welded ?? weldMeshVertices(mesh.positions);
  function refuse(reason: string): never {
    throw new Error(`Mesh physicalVertices ${reason}.`);
  }
  if (mesh.positions.length % 3 !== 0) refuse("needs complete XYZ positions");
  if (metadata === null) refuse("needs source and vertex arrays");
  if (metadata.vertices.length !== mesh.positions.length / 3)
    refuse("needs one source reference or null per render vertex");
  const sources: IPhysicalSources = preparePhysicalSources(metadata.sources);
  const coordinates: IAutoMovieWeldMeshVertices.IResult =
    welded ?? weldMeshVertices(mesh.positions);
  const labels: string[] = [];
  const vertices: number[] = [];
  const domains: Map<string, IDomain> = new Map();
  // The cell of each identity that a source point has. A vertex without a
  // source takes its cell's identity.
  const sourceCells: (number | undefined)[] = [];
  const cellIdentities: (number | undefined)[] = [];
  for (let vertex: number = 0; vertex < metadata.vertices.length; vertex++) {
    const reference: number | null = metadata.vertices[vertex];
    const cell: number = coordinates.vertices[vertex];
    if (reference === null) {
      const known: number | undefined = cellIdentities[cell];
      vertices.push(known ?? labels.length);
      if (known !== undefined) continue;
      cellIdentities[cell] = labels.length;
      labels.push(
        coordinates.labels.length === 0 ? "" : `position:${coordinates.labels[cell]}`,
      );
      continue;
    }
    if (
      !Number.isInteger(reference) ||
      reference < 0 ||
      reference >= sources.count
    )
      refuse(
        `vertices[${vertex}] must be null or a resident source reference`,
      );
    const { domain, id }: IPhysicalSources.IPoint = sources.at(reference);
    let own: IDomain | undefined = domains.get(domain);
    if (own === undefined) {
      own =
        { label: `source:[${JSON.stringify(domain)},`, identities: new Map() };
      domains.set(domain, own);
    }
    const known: number | undefined = own.identities.get(id);
    if (known !== undefined && sourceCells[known] !== cell)
      refuse(
        `source ${labels[known]} aliases stand at different points`,
      );
    vertices.push(known ?? labels.length);
    if (known !== undefined) continue;
    own.identities.set(id, labels.length);
    sourceCells[labels.length] = cell;
    labels.push(`${own.label}${id}]`);
  }
  return { labels, vertices };
}

/** The points of one domain that a vertex has referenced. */
interface IDomain {
  /** Start of each of their labels. */
  readonly label: string;
  /** Identity of each by its id. */
  readonly identities: Map<number, number>;
}
