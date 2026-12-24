import type { IAutoMovieGarmentRing } from "../../garment/IAutoMovieGarmentRing";
import type { IAutoMovieQuaternion } from "../../geometry/primitive/IAutoMovieQuaternion";
import type { IAutoMovieRigidTransform } from "../../geometry/primitive/IAutoMovieRigidTransform";
import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieMeshPhysicalVertices } from "../../model/IAutoMovieMeshPhysicalVertices";
import type { AutoMovieHumanoidBone } from "../../skeleton/AutoMovieHumanoidBone";

/**
 * Neutral wearer surface and landmarks from the same generation, in model metres, +Y up.
 *
 * @todo Waits for the engine to fit cloth to curves the wearer declares. Then
 *   those curves replace the joints and landmarks here.
 */
export interface IAutoMovieGarmentWearer {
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
   * Joint centres in the surface frame. Underwear uses both upper legs,
   * lower legs and upper arms to locate the hips, knees and shoulders.
   * Level sections and skirts use the horizontal direction from the
   * right hip to the left. A jointless support declares +X left and +Z front.
   */
  readonly joints: Readonly<Partial<Record<AutoMovieHumanoidBone, IAutoMovieVector3>>>;

  /**
   * The parts that cloth can go round, by the name that the placement of a piece gives in
   * `around`. Absent: the parts of a person, found from `joints`.
   */
  readonly rings?: Readonly<Record<string, IAutoMovieGarmentRing>>;

  /**
   * Frame of each bone in this surface, in the surface frame. A solid part of
   * the body states its place against the bone, so these frames put it inside
   * the skin. Supplied at bind rest, which no joint angles describe. A surface
   * in any other stance omits them, since its joint angles give the frames.
   */
  readonly frames?: Readonly<Partial<Record<AutoMovieHumanoidBone, IAutoMovieRigidTransform>>>;

  /**
   * Proper rotations from the native neutral skin (+X front, +Y up,
   * +Z right) to each current segment, named by the joint it hangs from. A
   * transverse cut follows the segment whose joint is nearest to its centre,
   * even in a seated, tilted or recumbent pose. Without any, a cut is level and
   * faces across the nearest pair of joints.
   */
  readonly orientation?: Readonly<Partial<Record<AutoMovieHumanoidBone, IAutoMovieQuaternion>>>;

  /**
   * Restrict the pattern to a subset of the skin. A physical seam point
   * belongs to the subset if any copy does. A cut edge can interpolate
   * towards an excluded row without including that endpoint.
   */
  readonly accepts?: (vertex: number) => boolean;
}
