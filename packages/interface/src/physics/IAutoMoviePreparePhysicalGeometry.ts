import type { IAutoMovieRigidTransform } from "../geometry/primitive/IAutoMovieRigidTransform";
import type { IAutoMovieSubjectBox } from "../production/subject/IAutoMovieSubjectBox";
import type { IAutoMovieContactReceipt } from "./IAutoMovieContactReceipt";
import type { IAutoMoviePhysicalShape } from "./IAutoMoviePhysicalShape";
import type { IAutoMoviePhysicalShapePairContact } from "./IAutoMoviePhysicalShapePairContact";

/**
 * One collider in its current body placement. Reusable initialized query entry;
 * it owns no physics world.
 */
export namespace IAutoMoviePreparePhysicalGeometry {
  /** One collider in its current body placement. */
  export interface ICollider {
    /** Scene body id. */
    body: string;
    /** Id of the link of that body which carries the shape. */
    link: string;
    /** The solid, in the axes of the link. */
    shape: IAutoMoviePhysicalShape;
    /** Current world placement of the link. */
    pose: IAutoMovieRigidTransform;
  }

  /** What a caller already holds for the two colliders of a contact query. */
  export interface IPrepared {
    /**
     * World boxes, metres, that enclose the colliders at their current poses.
     *
     * Each has to be rounded outward past the error of its placement, as the
     * outward physical shape bounds of Geometry are. A box rounded to nearest,
     * or one of another pose, can hide a contact. A wider box costs only work.
     */
    readonly a: IAutoMovieSubjectBox;
    /** The same box of the second collider. */
    readonly b: IAutoMovieSubjectBox;

    /**
     * The reader of the two shapes in this order, asked for only when the boxes
     * admit the pair. A caller can keep one while both shapes stay the same.
     * Omitted, the query prepares it.
     */
    readonly read?: () => IPairReader;
  }

  /**
   * Measure two prepared shapes at the poses of their links.
   *
   * It fills `gap` even for a pair beyond the prediction, metres, for which it
   * returns null.
   */
  export type IPairReader = (
    a: IAutoMovieRigidTransform,
    b: IAutoMovieRigidTransform,
    prediction: number,
    gap: IGap,
  ) => IAutoMoviePhysicalShapePairContact | null;

  /** Signed separation, metres: rounded down, rounded up and to nearest. */
  export interface IGap {
    near: number;
    far: number;
    distance: number;
  }

  /** Reusable initialized query entry; it owns no physics world. */
  export interface IQueries {
    /**
     * Null when farther apart than prediction; positive separation is never
     * contact.
     *
     * Synchronously query admitted placed colliders. seconds is a finite
     * local-second receipt label; prediction is finite nonnegative metres and
     * defaults to zero. Return null beyond prediction, otherwise a new
     * geometric receipt with null impulse. Positive separation is still
     * separation. The receipt carries `separationLower` for depth limits. A
     * query that cannot bound the separation omits it.
     *
     * A caller that asks about the same colliders several times can prepare
     * their boxes and their reader once and pass them as `prepared`. The answer
     * is the same with and without. Omitted, the query prepares them itself. It
     * borrows them for the call and keeps nothing.
     */
    contact: (
      a: IAutoMoviePreparePhysicalGeometry.ICollider,
      b: IAutoMoviePreparePhysicalGeometry.ICollider,
      t: number,
      prediction?: number,
      prepared?: IAutoMoviePreparePhysicalGeometry.IPrepared,
    ) => IAutoMovieContactReceipt | null;
    /**
     * Lowest world Y in metres for admitted sphere, capsule, box and
     * convex-hull shapes.
     *
     * Read the lowest world Y in metres across the admitted sphere, capsule,
     * box or convex-hull shape. The query borrows its collider and delegates
     * bounds calculation without retaining it or advancing dynamics.
     *
     * It prepares the shape for this one reading. To read one shape at several
     * poses, prepare its lowest-height reader in Geometry once. The heights are
     * the same.
     */
    minimumY: (collider: IAutoMoviePreparePhysicalGeometry.ICollider) => number;
    /**
     * Native-precision closest surface point, including from inside the
     * declared collider.
     *
     * Return a fresh nearest surface point in world metres, including for an
     * interior query. Collider and point are borrowed synchronously; query
     * admission failures propagate. This projects onto the surface, not into
     * the solid.
     *
     * It prepares the shape for this one point, which builds the faces of a hull
     * that carries only points. To project several points onto one shape, prepare
     * its nearest-point reader in Geometry once. The points are the same.
     */
    project: (
      collider: IAutoMoviePreparePhysicalGeometry.ICollider,
      point: IAutoMovieRigidTransform["position"],
    ) => IAutoMovieRigidTransform["position"];
  }
}
