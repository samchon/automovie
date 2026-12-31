import type { AutoMovieGeometryMeshReduction } from "../../geometry/mesh/AutoMovieGeometryMeshReduction";
import type { IAttributeSurface } from "../model-lod/IAttributeSurface";
import { certifySurfaceAttributes } from "../model-lod/certifySurfaceAttributes";
import { prepareAttributeSurface } from "../model-lod/prepareAttributeSurface";
import { digestPlainContent } from "../plain-content/digestPlainContent";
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
  request: Omit<AutoMovieGeometryMeshReduction.ICertifiedRequest, "error">,
  borrow: boolean = false,
): AutoMovieGeometryMeshReduction.IPrepared {
  const { positions: points, indices: triangles, lockedVertices, faceGroups, expectedUses } = request;
  const positions: number[] = borrow && Array.isArray(points) ? points : Array.from(points);
  const indices: number[] = borrow && Array.isArray(triangles) ? triangles : Array.from(triangles);
  const vertexCount: number = Math.floor(positions.length / 3);
  const minUses: number = request.minUses ?? 2;
  const base = collectLockedVertices(vertexCount, indices, faceGroups, lockedVertices);
  let geometryDigest: string | undefined;
  let baseLockDigest: string | undefined;
  let source: IPreparedReductionSource | undefined;
  let attributeSource: IAttributeSurface | undefined;
  let sourceBounds: AutoMovieGeometryMeshReduction.ICertificate["bounds"] | undefined;
  let ranking: ReturnType<typeof prepareReductionRanking> | undefined;

  function copyBounds(bounds: AutoMovieGeometryMeshReduction.ICertificate["bounds"]): AutoMovieGeometryMeshReduction.ICertificate["bounds"] {
    return {
      min: { ...bounds.min },
      max: { ...bounds.max },
      sphere: { center: { ...bounds.sphere.center }, radius: bounds.sphere.radius },
    };
  }

  function prepareSource(): IPreparedReductionSource {
    sourceBounds ??= measureReductionBounds(positions, vertexCount);
    const bounds: AutoMovieGeometryMeshReduction.ICertificate["bounds"] = sourceBounds;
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

  /** Encode the geometry and base locks once for all tiers and certificates. */
  function digestFor(error: number, mask: Uint8Array): string {
    geometryDigest ??= digestPlainContent({ positions, indices });
    const locked: string = mask === base.locked
      ? baseLockDigest ??= digestPlainContent(Array.from(mask))
      : digestPlainContent(Array.from(mask));
    return digestPlainContent({ geometry: geometryDigest, locked, error });
  }

  function certify(reduced: AutoMovieGeometryMeshReduction.IReduced, error: number): AutoMovieGeometryMeshReduction.ICertificate {
    return certifyReducedMesh(
      positions, indices, reduced.vertices, reduced.indices, error,
      base.locked, base.lockedCount, digestFor(error, base.locked), prepareSource(),
    );
  }

  function certifyAttributes(
    reduced: AutoMovieGeometryMeshReduction.IReduced,
    request: AutoMovieGeometryMeshReduction.IAttributeRequest,
  ): AutoMovieGeometryMeshReduction.IAttributeCertificate {
    if (attributeSource === undefined) {
      const { surface } = prepareSource();
      if (surface === null)
        return {
          certified: false,
          violating: [],
          maxNormalAngleDegrees: 180,
          maxVertexNormalAngleDegrees: 180,
        };
      attributeSource = prepareAttributeSurface(positions, surface.verts);
    }
    return certifySurfaceAttributes({ positions, source: attributeSource, reduced, request });
  }

  function reduceCertified(error: number, additionalLocks?: Iterable<number>): AutoMovieGeometryMeshReduction.ICertifiedResult {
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
    const candidate = (limit: number): AutoMovieGeometryMeshReduction.IReduced => compactReduced(
      vertexCount, reduceMesh(positions, indices, limit, locked, faces, ranking),
    );
    let reduced: AutoMovieGeometryMeshReduction.IReduced = candidate(error);
    let certificate: AutoMovieGeometryMeshReduction.ICertificate = certifyReducedMesh(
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
      const tighter: AutoMovieGeometryMeshReduction.IReduced = candidate(error * 0.5);
      // The certificate depends on connectivity, source ordinals and the
      // original error budget. A repeated candidate has the same refusal.
      if (
        tighter.indices.length === reduced.indices.length &&
        tighter.vertices.length === reduced.vertices.length &&
        tighter.vertices.every((v, i) => v === reduced.vertices[i]) &&
        tighter.indices.every((v, i) => v === reduced.indices[i])
      ) return { reduced: null, certificate };
      const tighterCert: AutoMovieGeometryMeshReduction.ICertificate = certifyReducedMesh(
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

  return { certify, certifyAttributes, reduceCertified };
}
