import type { IAutoMovieGarmentRing } from "../../garment/IAutoMovieGarmentRing";
import type { IAutoMovieQuaternion } from "../../geometry/primitive/IAutoMovieQuaternion";
import type { IAutoMovieRigidTransform } from "../../geometry/primitive/IAutoMovieRigidTransform";
import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieMesh } from "../../model/IAutoMovieMesh";
import type { IAutoMovieMeshPhysicalVertices } from "../../model/IAutoMovieMeshPhysicalVertices";

/** Neutral wearer surface and landmarks from the same generation, in model metres, +Y up. */
export interface IAutoMovieGarmentWearer {
  /**
   * Other physical surfaces in the same pose and metres as the skin.
   * They must clear each garment but do not contribute to body measurements.
   * Absent or empty when the skin alone is worn.
   */
  readonly obstacles?: readonly IAutoMovieGarmentWearer.IObstacle[];
  /** Finite XYZ triples in skin source order. */
  readonly positions: ArrayLike<number>;

  /** Outward triangles, three skin vertex indices per face. */
  readonly indices: ArrayLike<number>;

  /**
   * Optional seam correspondence in the same vertex order. Matching
   * physical sources share garment anchors across render splits. Without
   * a declared source, keep each skin row distinct even at contact.
   */
  readonly physicalVertices?: IAutoMovieMeshPhysicalVertices;

  /**
   * Joint centres in the surface frame, by the names that the wearer gives them. A layer hangs
   * from one of them by its name, and what cloth must cover is bounded between them.
   */
  readonly joints: Readonly<Partial<Record<string, IAutoMovieVector3>>>;

  /**
   * Pairs of joints that lie across the wearer, the one on its left first. A garment hangs as the
   * first pair faces, and a level cut as the nearest one does. Absent: `+X` is left and `+Z` front.
   */
  readonly pairs?: readonly (readonly [left: string, right: string])[];

  /**
   * The parts that cloth can go round, by the name that the placement of a piece gives in
   * `around`. Absent: none, so every piece starts flat and is drawn together there.
   */
  readonly rings?: Readonly<Record<string, IAutoMovieGarmentRing>>;

  /**
   * Frame of each joint in this surface, in the surface frame. A solid part of
   * the wearer states its place against the joint, so these frames put it inside
   * the skin. Supplied at bind rest, which no joint angles describe. A surface
   * in any other stance omits them, since its joint angles give the frames.
   */
  readonly frames?: Readonly<Partial<Record<string, IAutoMovieRigidTransform>>>;

  /**
   * Proper rotations from the native neutral skin (+X front, +Y up,
   * +Z right) to each current segment, named by the joint it hangs from. A
   * transverse cut follows the segment whose joint is nearest to its centre,
   * even in a seated, tilted or recumbent pose. Without any, a cut is level and
   * faces across the nearest pair of joints.
   */
  readonly orientation?: Readonly<Partial<Record<string, IAutoMovieQuaternion>>>;

  /**
   * Restrict the pattern to a subset of the skin. A physical seam point
   * belongs to the subset if any copy does. A cut edge can interpolate
   * towards an excluded row without including that endpoint.
   */
  readonly accepts?: (vertex: number) => boolean;
}

export namespace IAutoMovieGarmentWearer {
  /** A physical part in the frame of the wearer's skin. */
  export interface IObstacle {
    /** Stable part id reported beside a layer that meets it. */
    readonly id: string;
    /** Whether its surface encloses an interior. */
    readonly closed: boolean;
    /** Triangles of the current pose, in metres. */
    readonly mesh: IAutoMovieMesh;
  }
}
