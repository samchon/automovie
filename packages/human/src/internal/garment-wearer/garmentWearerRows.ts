import { AutoMovieGeometryMath, AutoMovieGeometryMeshTopologyOperations } from "@automovie/geometry";
import type {
  IAutoMovieGarmentWearer,
  IAutoMovieResolvedPhysicalVertices,
} from "@automovie/interface";

const resolveMeshPhysicalVertices = AutoMovieGeometryMath.resolveMeshPhysicalVertices;

/**
 * Share a cut and its normal across explicit skin seams. Only submit the
 * declared rows to Geometry. The other rows have no evidence of a shared bind
 * and may touch briefly even when the two surfaces move independently.
 */
export function garmentWearerRows(
  wearer: Pick<IAutoMovieGarmentWearer, "positions" | "physicalVertices">,
  accepted?: (row: number) => boolean,
): Uint32Array | undefined {
  const { physicalVertices, positions } = wearer;
  if (physicalVertices === undefined) return undefined;
  const { vertices, sources } = physicalVertices;
  if (vertices.length !== positions.length / 3)
    throw new RangeError("Expected one seam reference per wearer vertex.");
  // Geometry interns source pairs by their serialized key. Non-finite IDs
  // would all serialize as null, incorrectly joining independent edges.
  for (const { domain, id } of sources)
    if (!domain.trim() || !Number.isSafeInteger(id) || id < 0)
      throw new RangeError("Invalid wearer seam source.");
  const { count } = AutoMovieGeometryMeshTopologyOperations.preparePhysicalSources(sources);
  const references: number[] = [];
  const points: number[] = [];
  const rows: number[] = [];
  for (let i: number = 0; i < vertices.length; ++i) {
    const ref: number | null = vertices[i]!;
    if (ref === null) continue;
    if (!Number.isInteger(ref) || ref < 0 || count === null || ref >= count)
      throw new RangeError("Invalid wearer seam reference.");
    references.push(ref);
    rows.push(i);
    points.push(
      positions[3 * i]!,
      positions[3 * i + 1]!,
      positions[3 * i + 2]!,
    );
  }
  if (rows.length === 0) return undefined;
  const physical: IAutoMovieResolvedPhysicalVertices =
    resolveMeshPhysicalVertices({
      positions: points,
      physicalVertices: { sources, vertices: references },
    });
  if (physical.labels.length === rows.length) return undefined;
  // A material vertex is in the pattern if at least one incidence is.
  // Prefer an accepted skin row so its motion remains available at the cut.
  const representative: number[] = [];
  for (let i: number = 0; i < rows.length; ++i) {
    const id: number = physical.vertices[i]!;
    const prior: number | undefined = representative[id];
    const row: number = rows[i]!;
    if (prior === undefined || (accepted && !accepted(prior) && accepted(row)))
      representative[id] = row;
  }
  const mapped: Uint32Array = new Uint32Array(vertices.length);
  for (let i: number = 0; i < vertices.length; ++i) mapped[i] = i;
  for (let i: number = 0; i < rows.length; ++i) {
    const root: number = representative[physical.vertices[i]!]!;
    mapped[rows[i]!] = root;
  }
  return mapped;
}
