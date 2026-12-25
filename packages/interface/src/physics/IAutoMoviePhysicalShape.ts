import type { IAutoMovieRigidTransform } from "../geometry/primitive/IAutoMovieRigidTransform";
import type { IAutoMoviePhysicalShapeBox } from "./IAutoMoviePhysicalShapeBox";
import type { IAutoMoviePhysicalShapeCapsule } from "./IAutoMoviePhysicalShapeCapsule";
import type { IAutoMoviePhysicalShapeHull } from "./IAutoMoviePhysicalShapeHull";
import type { IAutoMoviePhysicalShapeSphere } from "./IAutoMoviePhysicalShapeSphere";

/**
 * A finite solid collider placed in its segment's bone frame.
 *
 * A kind discriminator chooses sphere, local-Y capsule, oriented box or convex
 * hull dimensions. The hull is the convex hull of its supplied shape-local
 * points. Every shape has an identity unique within its segment. Dimensions are
 * metres.
 */
export type IAutoMoviePhysicalShape =
  | IAutoMoviePhysicalShapeSphere
  | IAutoMoviePhysicalShapeCapsule
  | IAutoMoviePhysicalShapeBox
  | IAutoMoviePhysicalShapeHull;

/** The shape variants, selected by `kind`, and the fields they share. */
export namespace IAutoMoviePhysicalShape {
  /** Identity, material and placement every shape carries. */
  export interface IBase {
    /** Unique within its segment. */
    id: string;

    /** Name of what it is made of, which a contact reports. */
    material: string;

    /** Bone-local placement. */
    transform: IAutoMovieRigidTransform;
  }
}
