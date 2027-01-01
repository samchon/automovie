import type { IProjectedMeshErrorCertificate } from "../../internal/mesh-reduction/IProjectedMeshErrorCertificate";
import type { IProjectedMeshErrorView } from "../../internal/mesh-reduction/IProjectedMeshErrorView";
import type { IReducedMeshCertificate } from "../../internal/mesh-reduction/IReducedMeshCertificate";
import { certifyProjectedMeshError } from "../../internal/mesh-reduction/certifyProjectedMeshError";
import { compactReduced } from "../../internal/mesh-reduction/compactReduced";
import { prepareCertifiedReduction } from "../../internal/mesh-reduction/prepareCertifiedReduction";
import { reduceMesh } from "../../internal/mesh-reduction/reduceMesh";
import { reduceMeshWithWork } from "../../internal/mesh-reduction/reduceMeshWithWork";

/** Draw a dense surface with fewer of its own vertices. */
export namespace AutoMovieGeometryMeshReduction {
  /** Limits supplied by the owner of one reduction. Refusals propagate to that owner. */
  export interface IWork {
    /** Hold bytes of live typed scratch until the returned release is called. */
    readonly reserve: (bytes: number) => () => void;
    /** Charge logical reduction steps and the bytes of the source streams. */
    readonly debit: (resource: "operations" | "traversed", count?: number) => void;
  }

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

  /** A vertex stream that has to stay within a limit over both whole surfaces. */
  export interface IAttribute {
    /** One row for each vertex of the source, decoded to plain numbers. */
    readonly source: ArrayLike<number>;
    /** One row for each entry of `IReduced.vertices`. Absent where the tier keeps the rows of the source. */
    readonly reduced?: ArrayLike<number>;
    /** Members of a row. */
    readonly size: number;
    /** Largest change of each member, in the unit of the stream. */
    readonly limit: number;
    /** Hold the length of the change of a whole row to `limit`, not each member. */
    readonly together?: boolean;
  }

  /** The vertex normals of a source and a tier. They need no unit length. */
  export interface INormalAttribute {
    /** Three members for each vertex of the source. */
    readonly source: ArrayLike<number>;
    /** Three members for each entry of `IReduced.vertices`. Absent where the tier keeps those of the source. */
    readonly reduced?: ArrayLike<number>;
    /** Largest turn in degrees. From 180 on, a turn that cannot be bounded holds and counts as 180. */
    readonly maxDegrees: number;
    /**
     * Refine the certified turn, as far as the bounded division goes, until it exceeds the greatest
     * turn measured by at most this many degrees. Absent, refinement ends at `maxDegrees`.
     */
    readonly slackDegrees?: number;
  }

  /** The vertex streams to compare between a source and a tier. */
  export interface IAttributeRequest {
    /** Largest distance in position units between two points that are compared, the error of the tier. */
    readonly distance: number;
    readonly attributes: readonly IAttribute[];
    readonly normals?: INormalAttribute;
  }

  /** Whether a tier keeps the vertex streams of its source at every point of both surfaces. */
  export interface IAttributeCertificate {
    readonly certified: boolean;
    /**
     * Source vertices beside a loss, which can lock a retry. Empty for a certified tier, and for one
     * with foreign vertices, a source without a surface or a stream that lacks rows.
     */
    readonly violating: readonly number[];
    /** Upper bound of the turn of a normal between the surfaces. 180 for a refused tier. */
    readonly maxNormalAngleDegrees: number;
    /** Greatest turn at a drawn source vertex that the tier removed. 180 for a refused tier. */
    readonly maxVertexNormalAngleDegrees: number;
  }

  /** One immutable source snapshot for independently certified tiers. */
  export interface IPrepared {
    /** Additional locks belong only to this candidate, including a retry. */
    reduceCertified(error: number, additionalLocks?: Iterable<number>): ICertifiedResult;
    /** Check a supplied tier against the original source and base locks. */
    certify(reduced: IReduced, error: number): ICertificate;
    /**
     * Check what a tier carries on its vertices, over both whole surfaces.
     *
     * Vertices that agree do not suffice, for a turned diagonal changes what lies between them.
     * Corresponding points are at most `distance` apart, but `certify` or `reduceCertified` alone
     * decides the surface error. A comparison that ends undecided is refused.
     */
    certifyAttributes(reduced: IReduced, request: IAttributeRequest): IAttributeCertificate;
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
   * @param work Optional source traversal, operation and scratch limits. The caller owns
   *   storage of the returned ordinary arrays.
   */
  export function reduce(
    positions: ArrayLike<number>,
    indices: ArrayLike<number>,
    error: number,
    work?: IWork,
  ): IReduced {
    if (work) return reduceMeshWithWork(positions, indices, error, work);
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
