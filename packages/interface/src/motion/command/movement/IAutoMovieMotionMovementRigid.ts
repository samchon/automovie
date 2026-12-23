import type { IAutoMovieWind } from "../../../physics/IAutoMovieWind";
import type { IAutoMovieMotionRigidBody } from "./IAutoMovieMotionRigidBody";
import type { IAutoMovieMotionRigidBreak } from "./IAutoMovieMotionRigidBreak";
import type { IAutoMovieMotionRigidCloth } from "./IAutoMovieMotionRigidCloth";
import type { IAutoMovieMotionRigidTarget } from "./IAutoMovieMotionRigidTarget";
import type { IAutoMovieMotionRigidWatch } from "./IAutoMovieMotionRigidWatch";
import type { IAutoMovieMotionSupportPlane } from "./IAutoMovieMotionSupportPlane";

/**
 * Loose bodies that fall, roll, slide, spin and strike under gravity.
 *
 * @todo Waits for the engine to relate measured distances, angles, contacts and
 *   forces to bounds. Then that relation, a compiled shape or a pair of frames
 *   replaces this type.
 */
export interface IAutoMovieMotionMovementRigid {
  /** The loose bodies. */
  readonly type: "rigid";

  /** The bodies let go; none when only a broken prop's pieces move. */
  readonly bodies: readonly IAutoMovieMotionRigidBody[];

  /** The prop that breaks into further bodies; none when absent. */
  readonly breaks?: IAutoMovieMotionRigidBreak;

  /** Planes the bodies meet besides the fixed ones; none when absent. */
  readonly planes?: readonly IAutoMovieMotionSupportPlane[];

  /**
   * What a flying shaft may strike and stay in. The first one struck publishes
   * `impact` and `impact:<id>`. None when absent.
   */
  readonly targets?: readonly IAutoMovieMotionRigidTarget[];

  /** A pinned cloth that pushes the bodies and is pushed; none when absent. */
  readonly cloth?: IAutoMovieMotionRigidCloth;

  /** The shot's wind; still air when absent. */
  readonly wind?: IAutoMovieWind;

  /** What to report as cues; nothing when absent. */
  readonly watch?: readonly IAutoMovieMotionRigidWatch[];

  /**
   * Last film second. Omit to stop when all bodies rest.
   *
   * The compiler controls integration and convergence. If it cannot
   * establish the requested end condition, it reports a refusal.
   */
  readonly end?: number;
}
