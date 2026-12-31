import type { AutoMovieGeometryMeshReduction } from "../../geometry/mesh/AutoMovieGeometryMeshReduction";
import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import type { INearestSurfacePoint } from "../mesh-nearest/INearestSurfacePoint";
import { packReductionFaces } from "../mesh-reduction/packReductionFaces";
import type { IAttributeLayer } from "./IAttributeLayer";
import type { IAttributeSurface } from "./IAttributeSurface";
import { boundSurfaceAttributes } from "./boundSurfaceAttributes";
import { measureDirectionTurn } from "./measureDirectionTurn";
import { prepareAttributeSurface } from "./prepareAttributeSurface";

/**
 * Certify that a reduced surface keeps the vertex streams of its source everywhere.
 *
 * Each drawn vertex that the surface removed is compared first with the nearest reduced
 * triangle, because one search refuses most candidates there and names what to keep. Where
 * all of them hold, `boundSurfaceAttributes` bounds what lies between the vertices of either
 * surface.
 *
 * @param props.source The triangles of the source, prepared once for all its candidates.
 * @param props.holds A further condition on a removed vertex, given the three vertices of the
 *   nearest reduced triangle and the point there.
 */
export function certifySurfaceAttributes(props: {
  readonly positions: ArrayLike<number>;
  readonly source: IAttributeSurface;
  readonly reduced: { readonly vertices: readonly number[]; readonly indices: readonly number[] };
  readonly request: AutoMovieGeometryMeshReduction.IAttributeRequest;
  readonly holds?: (
    vertex: number,
    corners: readonly [number, number, number],
    hit: INearestSurfacePoint,
  ) => boolean;
}): AutoMovieGeometryMeshReduction.IAttributeCertificate {
  const { positions, source, reduced, request, holds } = props;
  const { distance, attributes, normals } = request;
  if (attributes.length === 0 && normals === undefined && holds === undefined)
    return admit(0, 0);

  const vertexCount: number = positions.length / 3;
  const triangles: Int32Array | null = packReductionFaces(
    reduced.indices.map((slot: number): number => reduced.vertices[slot] ?? -1),
    vertexCount,
  );
  if (triangles === null) return refuse([]);

  // A vertex that the tier lists twice draws one row in this comparison, so both have to agree.
  const clashes: Set<number> = new Set();
  const layers: IAttributeLayer[] = [];
  for (const { source: own, reduced: drawn, size, limit, together } of attributes) {
    const spread: ArrayLike<number> | null = spreadRows(own, drawn, size);
    if (spread === null) return refuse([]);
    layers.push({ source: own, reduced: spread, size, limit, together: together ?? false });
  }
  const directions: ArrayLike<number> | null | undefined =
    normals && spreadRows(normals.source, normals.reduced, 3);
  if (directions === null) return refuse([]);
  // No angle exceeds 180. A broken stream or a normal without a direction counts as infinite.
  const maxDegrees: number = Math.min(180, normals?.maxDegrees ?? 0);
  if (clashes.size > 0) return refuse([...clashes]);

  const surface: IAttributeSurface = prepareAttributeSurface(positions, triangles);
  // Only vertices of source triangles are drawn. Those that the tier keeps are compared
  // with the surfaces around them.
  const removed: Uint8Array = new Uint8Array(vertexCount);
  for (let i: number = 0; i < source.triangles.length; ++i) removed[source.triangles[i]!] = 1;
  for (const vertex of reduced.vertices) removed[vertex] = 0;

  const violating: number[] = [];
  let maxVertexNormalAngleDegrees: number = 0;
  for (let v: number = 0; v < vertexCount; ++v)
    if (removed[v] === 1 && !isKept(v)) violating.push(v);
  // A candidate that loses a vertex is refused already.
  if (violating.length > 0) return refuse(violating);
  if (layers.length === 0 && normals === undefined) return admit(0, 0);

  const { lost, maxNormalAngleDegrees } = boundSurfaceAttributes({
    positions,
    source,
    reduced: surface,
    layers,
    normals: normals === undefined || directions === undefined
      ? null
      : { source: normals.source, reduced: directions },
    maxDegrees,
    slackDegrees: normals?.slackDegrees ?? Infinity,
    distance,
  });
  if (lost.size === 0)
    return admit(
      Math.max(maxVertexNormalAngleDegrees, maxNormalAngleDegrees),
      maxVertexNormalAngleDegrees,
    );
  // To hold a removed vertex can restore the edges around it. Without one, the
  // vertices still tell where the candidate fails.
  const restoring: readonly number[] = [...lost].filter((v: number): boolean => removed[v] === 1);
  return refuse(restoring.length > 0 ? restoring : [...lost]);

  /** Give the rows of a tier the numbers of the source vertices, or null for a stream that lacks rows. */
  function spreadRows(
    own: ArrayLike<number>,
    drawn: ArrayLike<number> | undefined,
    size: number,
  ): ArrayLike<number> | null {
    if (own.length < size * vertexCount) return null;
    if (drawn === undefined) return own;
    if (drawn.length < size * reduced.vertices.length) return null;
    const rows: Float64Array = new Float64Array(size * vertexCount);
    const seen: Uint8Array = new Uint8Array(vertexCount);
    for (const [slot, vertex] of reduced.vertices.entries()) {
      for (let k: number = 0; k < size; ++k) {
        const value: number = drawn[size * slot + k]!;
        if (seen[vertex] === 1 && rows[size * vertex + k] !== value) clashes.add(vertex);
        rows[size * vertex + k] = value;
      }
      seen[vertex] = 1;
    }
    return rows;
  }

  /** Whether the nearest reduced triangle gives a removed vertex what it held. */
  function isKept(v: number): boolean {
    const hit: INearestSurfacePoint | null = surface.nearest([
      positions[3 * v]!, positions[3 * v + 1]!, positions[3 * v + 2]!,
    ]);
    if (hit === null || hit.distance - hit.error > distance) return false;
    const at: number = 3 * hit.triangle;
    const corners: readonly [number, number, number] = [
      surface.triangles[at]!, surface.triangles[at + 1]!, surface.triangles[at + 2]!,
    ];
    /** The value that the reduced triangle gives where the vertex was. */
    const blend = (stream: ArrayLike<number>, size: number, k: number): number =>
      hit.weights[0] * stream[size * corners[0] + k]! +
      hit.weights[1] * stream[size * corners[1] + k]! +
      hit.weights[2] * stream[size * corners[2] + k]!;
    for (const { source: own, reduced: drawn, size, limit, together } of layers) {
      let total: number = 0;
      for (let k: number = 0; k < size; ++k) {
        const excess: number = Math.abs(own[size * v + k]! - blend(drawn, size, k));
        total = together ? hypotBinary64(total, excess) : excess;
        if (total > limit) return false;
      }
    }
    if (normals !== undefined && directions) {
      const { source: own } = normals;
      const degrees: number = measureDirectionTurn(
        own[3 * v]!, own[3 * v + 1]!, own[3 * v + 2]!,
        blend(directions, 3, 0), blend(directions, 3, 1), blend(directions, 3, 2),
      );
      if (degrees > maxDegrees) return false;
      maxVertexNormalAngleDegrees = Math.max(maxVertexNormalAngleDegrees, degrees);
    }
    return holds?.(v, corners, hit) ?? true;
  }
}

function admit(
  maxNormalAngleDegrees: number,
  maxVertexNormalAngleDegrees: number,
): AutoMovieGeometryMeshReduction.IAttributeCertificate {
  return { certified: true, violating: [], maxNormalAngleDegrees, maxVertexNormalAngleDegrees };
}

function refuse(violating: readonly number[]): AutoMovieGeometryMeshReduction.IAttributeCertificate {
  return {
    certified: false,
    violating,
    maxNormalAngleDegrees: 180,
    maxVertexNormalAngleDegrees: 180,
  };
}
