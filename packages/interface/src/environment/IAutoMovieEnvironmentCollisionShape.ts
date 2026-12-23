import type { IAutoMovieRigidTransform } from "../geometry/primitive/IAutoMovieRigidTransform";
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
   * Identifier of its material. An unknown material carries no implicit friction.
   *
   * @todo Waits for the engine's contact to read a material's record. Then this
   *   is the record itself; until then a pair with a stated material has to stand
   *   on the side of the body that moves.
   */
  readonly material: string | null;

  /** Source geometry for narrow phase, independent of the bounding volume. */
  readonly geometry: IAutoMoviePhysicsGeometry | IAutoMovieEnvironmentGroundGeometry;
}
