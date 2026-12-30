import type { AutoMovieGeometryMeshReduction as Mesh } from "../../geometry/mesh/AutoMovieGeometryMeshReduction";
import { digestSha256Bytes } from "../picture-encoding/digestSha256Bytes";
import { encodePlainContent } from "../plain-content/encodePlainContent";
import type { IPreparedReductionSource } from "./IPreparedReductionSource";
import { certifyReducedMesh } from "./certifyReducedMesh";
import { collectLockedVertices } from "./collectLockedVertices";
import { compactReduced } from "./compactReduced";
import { prepareReductionRanking } from "./prepareReductionRanking";
import { measureReductionBounds } from "./measureReductionBounds";
import { prepareReductionSource } from "./prepareReductionSource";
import { reduceMesh } from "./reduceMesh";

/** Prepare source-only work once. Only a synchronous single certification may borrow arrays. */
export function prepareCertifiedReduction(
  request: Omit<Mesh.ICertifiedRequest, "error">,
  borrow: boolean = false,
): Mesh.IPrepared {
  const { positions: points, indices: triangles, lockedVertices, faceGroups, expectedUses } = request;
  const positions: number[] = borrow && Array.isArray(points) ? points : Array.from(points);
  const indices: number[] = borrow && Array.isArray(triangles) ? triangles : Array.from(triangles);
  const vertexCount: number = Math.floor(positions.length / 3);
  const minUses: number = request.minUses ?? 2;
  const base = collectLockedVertices(vertexCount, indices, faceGroups, lockedVertices);
  const baseMask: number[] = Array.from(base.locked);
  let source: IPreparedReductionSource | undefined;
  let sourceBounds: Mesh.ICertificate["bounds"] | undefined;
  let ranking: ReturnType<typeof prepareReductionRanking> | undefined;

  function copyBounds(bounds: Mesh.ICertificate["bounds"]): Mesh.ICertificate["bounds"] {
    return {
      min: { ...bounds.min },
      max: { ...bounds.max },
      sphere: { center: { ...bounds.sphere.center }, radius: bounds.sphere.radius },
    };
  }

  function prepareSource(): IPreparedReductionSource {
    const bounds: Mesh.ICertificate["bounds"] = sourceBounds ??= measureReductionBounds(positions, vertexCount);
    // A consumer may edit its returned vectors. Only the internal surface
    // and its lazily built index are shared with subsequent requests.
    return {
      bounds: copyBounds(bounds),
      get surface(): IPreparedReductionSource["surface"] {
        source ??= prepareReductionSource(positions, indices, bounds);
        return source.surface;
      },
    };
  }

  function digestFor(error: number, mask: Uint8Array): string {
    return digestSha256Bytes(encodePlainContent({
      positions, indices, locked: mask === base.locked ? baseMask : Array.from(mask), error,
    }).bytes);
  }

  function certify(reduced: Mesh.IReduced, error: number): Mesh.ICertificate {
    return certifyReducedMesh(
      positions, indices, reduced.vertices, reduced.indices, error,
      base.locked, base.lockedCount, digestFor(error, base.locked), prepareSource(),
    );
  }

  function reduceCertified(error: number, additionalLocks?: Iterable<number>): Mesh.ICertifiedResult {
    let { locked, lockedCount } = base;
    if (additionalLocks)
      for (const v of additionalLocks) {
        if (!Number.isInteger(v) || v < 0 || v >= vertexCount || locked[v]) continue;
        if (locked === base.locked) locked = locked.slice();
        locked[v] = 1;
        ++lockedCount;
      }
    const digest: string = digestFor(error, locked);
    if (expectedUses !== undefined && expectedUses < minUses) {
      const { bounds } = prepareSource();
      const sourceTriangleCount: number = Math.floor(indices.length / 3);
      return {
        reduced: null,
        certificate: {
          requestedError: error,
          lockedVertexCount: lockedCount,
          sourceTriangleCount,
          digest,
          certified: false,
          reason: "unprofitable",
          forwardError: 0,
          reverseError: 0,
          twoSidedError: 0,
          maxNormalAngleDegrees: 0,
          reducedTriangleCount: sourceTriangleCount,
          subdivisions: 0,
          bounds,
        },
      };
    }
    if (error >= 0 && error < Infinity && vertexCount > 0 && indices.length >= 3) {
      // Admissible error tolerance and non-empty indexed mesh.
    } else {
      return {
        reduced: null,
        certificate: certifyReducedMesh(
          positions,
          indices,
          [],
          [],
          error,
          locked,
          lockedCount,
          digest,
          prepareSource(),
        ),
      };
    }
    const preparedSource: IPreparedReductionSource = prepareSource();
    if (preparedSource.surface === null)
      return {
        reduced: null,
        certificate: certifyReducedMesh(
          positions, indices, [], [], error, locked, lockedCount, digest, preparedSource,
        ),
      };
    const faces: Int32Array = preparedSource.surface.verts;
    // Collapse mutates the plane sums and adjacency. Keep only the initial
    // state across tiers, and give each candidate independent working rows.
    ranking ??= prepareReductionRanking(positions, faces, vertexCount);
    const candidate = (limit: number): Mesh.IReduced => compactReduced(
      vertexCount, reduceMesh(positions, indices, limit, locked, faces, ranking),
    );
    let reduced: Mesh.IReduced = candidate(error);
    let certificate: Mesh.ICertificate = certifyReducedMesh(
      positions,
      indices,
      reduced.vertices,
      reduced.indices,
      error,
      locked,
      lockedCount,
      digest,
      preparedSource,
    );
    // Vertex/midpoint checks in reduceMesh can leave interior chord sag slightly above `error`
    // on curved surfaces; retry once at half tolerance before falling back to full geometry.
    if (!certificate.certified && error > 0) {
      const tighter: Mesh.IReduced = candidate(error * 0.5);
      // The certificate depends on connectivity, source ordinals and the
      // original error budget. A repeated candidate has the same refusal.
      if (
        tighter.indices.length === reduced.indices.length &&
        tighter.vertices.length === reduced.vertices.length &&
        tighter.vertices.every((v, i) => v === reduced.vertices[i]) &&
        tighter.indices.every((v, i) => v === reduced.indices[i])
      ) return { reduced: null, certificate };
      const tighterCert: Mesh.ICertificate = certifyReducedMesh(
        positions,
        indices,
        tighter.vertices,
        tighter.indices,
        error,
        locked,
        lockedCount,
        digest,
        preparedSource,
      );
      if (tighterCert.certified) {
        reduced = tighter;
        certificate = tighterCert;
      }
    }
    return {
      reduced: certificate.certified ? reduced : null,
      certificate,
    };
  }

  return { certify, reduceCertified };
}
