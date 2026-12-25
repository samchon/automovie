import type { IAutoMovieRigidTransform } from "../geometry/primitive/IAutoMovieRigidTransform";
import type { IAutoMovieModelSubstance } from "../model/declaration/IAutoMovieModelSubstance";
import type { IAutoMoviePhysicsGeometry } from "../physics";
import type { IAutoMovieWorldBounds } from "../production/scene/IAutoMovieWorldBounds";
import type { IAutoMovieEnvironmentGroundGeometry } from "./IAutoMovieEnvironmentGroundGeometry";

/** One witness candidate. Drake geometry_state.cc:435–468 separates anchored geometry. */
export interface IAutoMovieEnvironmentCollisionShape {
  /** Unique shape occurrence for diagnostics and witness exclusion. */
  readonly id: string;

  /** Placement or built entry that owns the shape. */
  readonly entryId: string;

  /** Model part or built element id, null for a ground patch. */
  readonly partId: string | null;

  /** Shape to world at rest, in metres. */
  readonly frame: IAutoMovieRigidTransform;

  /** Closed world AABB at rest in metres. */
  readonly bounds: IAutoMovieWorldBounds;

  /** Fixed to the world. Motion publishes time-dependent geometry for other bodies. */
  readonly anchored: boolean;

  /**
   * Record of its material with the friction it measured. A material known by its name
   * alone has only its identifier, and null is an unknown one. Neither carries an
   * implicit friction.
   */
  readonly material: IAutoMovieModelSubstance | null;

  /** Source geometry for narrow phase, independent of the bounding volume. */
  readonly geometry: IAutoMoviePhysicsGeometry | IAutoMovieEnvironmentGroundGeometry;
}
