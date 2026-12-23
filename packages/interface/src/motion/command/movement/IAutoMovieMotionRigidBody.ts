import type { IAutoMovieCompilerReference } from "../../../compiler";
import type { IAutoMovieRigidTransform } from "../../../geometry/primitive/IAutoMovieRigidTransform";
import type { IAutoMovieVector3 } from "../../../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieMotionPropLaunchAimSpeed } from "../../entity/prop/IAutoMovieMotionPropLaunchAimSpeed";
import type { IAutoMovieMotionDeparture } from "./IAutoMovieMotionDeparture";
import type { IAutoMovieMotionRigidShape } from "./IAutoMovieMotionRigidShape";

/**
 * One loose or fixed body at the second it is let go.
 *
 * @todo Waits for the engine to relate measured distances, angles, contacts and
 *   forces to bounds. Then that relation, a compiled shape or a pair of frames
 *   replaces this type.
 */
export interface IAutoMovieMotionRigidBody {
  /** The displayed prop. Absent for a body without a rig. */
  readonly model?: IAutoMovieCompilerReference<"model" | "supplied-model">;

  /** What its contact and its mass come from. */
  readonly shape: IAutoMovieMotionRigidShape;

  /** The world frame it starts from, or the moving entity it leaves. */
  readonly from: IAutoMovieRigidTransform | IAutoMovieMotionDeparture;

  /** The film second it is let go; a departure's own when it leaves one. */
  readonly start?: number;

  /**
   * World metres per second, or the speed that carries it through a world
   * point; at rest or the departure's own when absent.
   */
  readonly velocity?: IAutoMovieVector3 | IAutoMovieMotionPropLaunchAimSpeed;

  /**
   * The world velocity of the mount it is let go from, metres per second, added
   * to `velocity`. A stated speed is then relative to the mount. None when
   * absent.
   */
  readonly carrier?: IAutoMovieVector3;

  /**
   * World angular velocity, radians per second. When absent, a round body
   * starts without contact slip and any other without turning.
   */
  readonly spin?: IAutoMovieVector3;

  /** Whether it never moves, as a table or a lane; false when absent. */
  readonly fixed?: boolean;
}
