import type { IProjectedMeshErrorCertificate } from "../../internal/mesh-reduction/IProjectedMeshErrorCertificate";
import type { IProjectedMeshErrorView } from "../../internal/mesh-reduction/IProjectedMeshErrorView";
import type { IReducedMeshCertificate } from "../../internal/mesh-reduction/IReducedMeshCertificate";
import { certifyProjectedMeshError } from "../../internal/mesh-reduction/certifyProjectedMeshError";
import { compactReduced } from "../../internal/mesh-reduction/compactReduced";
import { prepareCertifiedReduction } from "../../internal/mesh-reduction/prepareCertifiedReduction";
import { reduceMesh } from "../../internal/mesh-reduction/reduceMesh";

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

  /** One immutable source snapshot for independently certified tiers. */
  export interface IPrepared {
    /** Additional locks belong only to this candidate, including a retry. */
    reduceCertified(error: number, additionalLocks?: Iterable<number>): ICertifiedResult;
    /** Check a supplied tier against the original source and base locks. */
    certify(reduced: IReduced, error: number): ICertificate;
  }

  /**
   * Snapshot a source mesh, groups and one-shot locks once for several tiers.
   *
   * The first geometric request prepares the source surface. An unmatched
   * triangle requests its search tree. Replace the reader on a source edit.
   */
  export function prepare(request: Omit<ICertifiedRequest, "error">): IPrepared {
    return prepareCertifiedReduction(request);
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
    return prepareCertifiedReduction(request).reduceCertified(request.error);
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
    return prepareCertifiedReduction({ ...options, positions, indices }, true)
      .certify(reduced, error);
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
