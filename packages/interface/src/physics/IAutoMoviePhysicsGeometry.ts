import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";
import type { IAutoMoviePhysicalShapeBox } from "./IAutoMoviePhysicalShapeBox";
import type { IAutoMoviePhysicalShapeCapsule } from "./IAutoMoviePhysicalShapeCapsule";
import type { IAutoMoviePhysicalShapeSphere } from "./IAutoMoviePhysicalShapeSphere";

/** Shape-local solid in metres. Its owner supplies placement and identity. */
export type IAutoMoviePhysicsGeometry =
  | Readonly<Pick<IAutoMoviePhysicalShapeSphere, "kind" | "radius">>
  | Readonly<
      Pick<IAutoMoviePhysicalShapeCapsule, "kind" | "radius" | "halfLength">
    >
  | Readonly<Pick<IAutoMoviePhysicalShapeBox, "kind" | "halfExtents">>
  | IAutoMoviePhysicsGeometry.IHull;

export namespace IAutoMoviePhysicsGeometry {
  /** Physics builds the convex boundary once for this point set. */
  export interface IHull {
    /** Convex polytope. */
    readonly kind: "hull";

    /**
     * Noncoplanar surface points in the shape frame, in metres.
     *
     * @minItems 4
     */
    readonly points: readonly IAutoMovieVector3[];
  }
}
