import type { IProjectedMeshErrorCertificate } from "../../internal/mesh-reduction/IProjectedMeshErrorCertificate";
import type { IProjectedMeshErrorView } from "../../internal/mesh-reduction/IProjectedMeshErrorView";
import type { IReducedMeshCertificate } from "../../internal/mesh-reduction/IReducedMeshCertificate";
import { certifyProjectedMeshError } from "../../internal/mesh-reduction/certifyProjectedMeshError";
import { certifyReducedMesh } from "../../internal/mesh-reduction/certifyReducedMesh";
import { collectLockedVertices } from "../../internal/mesh-reduction/collectLockedVertices";
import { measureReductionBounds } from "../../internal/mesh-reduction/measureReductionBounds";
import { prepareReductionSource } from "../../internal/mesh-reduction/prepareReductionSource";
import { reduceMesh } from "../../internal/mesh-reduction/reduceMesh";
import { digestSha256Bytes } from "../../internal/picture-encoding/digestSha256Bytes";
import { encodePlainContent } from "../../internal/plain-content/encodePlainContent";

/** Draw a dense surface with fewer of its own vertices. */
export namespace AutoMovieGeometryMeshReduction {
  /** The kept part of a mesh. */
  export interface IReduced {
    /** Source vertex of each kept one, in the source's order. */
    readonly vertices: number[];
    /** Kept vertices of each face, three per face. */
    readonly indices: number[];
  }

  /** Input for camera-independent certified mesh reduction. */
  export interface ICertifiedRequest {
    /** Coordinate triples of a welded mesh. */
    readonly positions: ArrayLike<number>;
    /** Vertex triples of its faces. */
    readonly indices: ArrayLike<number>;
    /** Largest allowed geometric surface error in position units. */
    readonly error: number;
    /** Optional explicit locked vertex indices (contacts, identifiers, creases). */
    readonly lockedVertices?: Iterable<number>;
    /** Optional per-triangle group/material ids; vertices on group boundaries stay locked. */
    readonly faceGroups?: ArrayLike<number>;
    /** Expected reuse count; when below `minUses`, reduction is skipped as unprofitable. */
    readonly expectedUses?: number;
    /** Minimum reuse count required for profitable reduction (defaults to 2 when `expectedUses` is given). */
    readonly minUses?: number;
  }

  /** Camera-independent geometric error certificate for a reduced mesh. */
  export type ICertificate = IReducedMeshCertificate;

  /** Certified reduction output pairing the optional reduced mesh with its certificate. */
  export interface ICertifiedResult {
    readonly reduced: IReduced | null;
    readonly certificate: ICertificate;
  }

  /** View parameters used to certify projected pixel error from a geometric certificate. */
  export type IProjectedErrorView = IProjectedMeshErrorView;

  /** Result of projected pixel error certification. */
  export type IProjectedErrorCertificate = IProjectedMeshErrorCertificate;

  /**
   * Take away vertices while the surface stays within an error.
   *
   * No vertex moves, so the reduced mesh follows any deformation of the source when it
   * reads the places of its own vertices there. The ends of open edges all stay, and so
   * does a vertex that the reduced surface would leave by more than the error.
   *
   * @param positions Coordinate triples of a mesh without repeated vertices.
   * @param indices Vertex triples of its faces.
   * @param error Largest distance of a source vertex from the reduced surface, in the unit
   *   of the positions.
   */
  export function reduce(
    positions: ArrayLike<number>,
    indices: ArrayLike<number>,
    error: number,
  ): IReduced {
    return compactReduced(positions.length / 3, reduceMesh(positions, indices, error));
  }

  /**
   * Reduce a mesh with locked boundaries/seams and produce a camera-independent
   * two-sided geometric error certificate. Skips reduction when `expectedUses` is
   * below `minUses` so single-use unprofitable sources stay full without setup cost.
   */
  export function reduceCertified(request: ICertifiedRequest): ICertifiedResult {
    const { error, lockedVertices, faceGroups, expectedUses } = request;
    // The digest needs plain number arrays. Use those same snapshots for
    // the seam mask, bounds and any reduction rather than reading twice.
    const positions: number[] = Array.from(request.positions);
    const indices: number[] = Array.from(request.indices);
    const vertexCount: number = Math.floor(positions.length / 3);
    const minUses: number = request.minUses ?? 2;
    const { locked, lockedCount } = collectLockedVertices(
      vertexCount,
      indices,
      faceGroups,
      lockedVertices,
    );
    const digest: string = digestSha256Bytes(
      encodePlainContent({
        positions,
        indices,
        locked: Array.from(locked),
        error,
      }).bytes,
    );
    if (expectedUses !== undefined && expectedUses < minUses) {
      const bounds = measureReductionBounds(positions, vertexCount);
      const sourceTriangleCount: number = Math.floor(indices.length / 3);
      const zero = { x: 0, y: 0, z: 0 };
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
          bounds: bounds.min.x === Infinity ? { min: zero, max: zero, sphere: { center: zero, radius: 0 } } : bounds,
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
        ),
      };
    }
    const preparedSource = prepareReductionSource(positions, indices);
    let reduced: IReduced = compactReduced(
      vertexCount,
      reduceMesh(positions, indices, error, locked),
    );
    let certificate: ICertificate = certifyReducedMesh(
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
      const tighter: IReduced = compactReduced(
        vertexCount,
        reduceMesh(positions, indices, error * 0.5, locked),
      );
      const tighterCert: ICertificate = certifyReducedMesh(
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

  /**
   * Independently certify any candidate reduced mesh against its source under
   * locked boundaries/seams and a two-sided interior geometric error bound.
   */
  export function certify(
    positions: ArrayLike<number>,
    indices: ArrayLike<number>,
    reduced: IReduced,
    error: number,
    options?: Pick<ICertifiedRequest, "lockedVertices" | "faceGroups">,
  ): ICertificate {
    const vertexCount: number = Math.floor(positions.length / 3);
    const { locked, lockedCount } = collectLockedVertices(
      vertexCount,
      indices,
      options?.faceGroups,
      options?.lockedVertices,
    );
    const digest: string = digestSha256Bytes(
      encodePlainContent({
        positions: Array.isArray(positions) ? positions : Array.from(positions),
        indices: Array.isArray(indices) ? indices : Array.from(indices),
        locked: Array.from(locked),
        error,
      }).bytes,
    );
    return certifyReducedMesh(
      positions,
      indices,
      reduced.vertices,
      reduced.indices,
      error,
      locked,
      lockedCount,
      digest,
    );
  }

  /**
   * Certify projected pixel error for a specific view separately from camera-independent
   * geometric reduction. Unproved views (no positive depth bound, exact passes, shading
   * violations, silhouette ownership changes, or pixel error above limit) reject reduction.
   */
  export function certifyProjectedError(
    certificate: ICertificate,
    view: IProjectedErrorView,
  ): IProjectedErrorCertificate {
    return certifyProjectedMeshError(certificate, view);
  }
}

function compactReduced(
  vertexCount: number,
  faces: readonly number[],
): AutoMovieGeometryMeshReduction.IReduced {
  const slots: Int32Array = new Int32Array(vertexCount);
  for (let i: number = 0; i < faces.length; ++i) slots[faces[i]!] = 1;
  const vertices: number[] = [];
  for (let vertex: number = 0; vertex < vertexCount; ++vertex) {
    if (slots[vertex]) {
      slots[vertex] = vertices.length;
      vertices.push(vertex);
    }
  }
  const indices: number[] = new Array<number>(faces.length);
  for (let i: number = 0; i < faces.length; ++i) indices[i] = slots[faces[i]!]!;
  return { vertices, indices };
}
