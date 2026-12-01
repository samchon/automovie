import type { AutoMovieHumanSide } from "../human/AutoMovieHumanSide";
import type { IAutoMovieProjectile } from "../physics/IAutoMovieProjectile";
import type { IAutoMovieMotionHumanThrowObjectForm } from "./IAutoMovieMotionHumanThrowObjectForm";
import type { IAutoMovieMotionHumanThrowObjectLever } from "./IAutoMovieMotionHumanThrowObjectLever";
import type { IAutoMovieMotionManner } from "./IAutoMovieMotionManner";
import type { IAutoMovieMotionTarget } from "./IAutoMovieMotionTarget";

/**
 * A one-handed throw that releases a held prop toward a target.
 *
 * Use `AutoMovieMotionHumanThrowCatch.throwObject` in a chain for a throw from
 * a held stance or over a carrier. The plan reports `windup`, `cocked`,
 * `release`, `followThrough` and `recover`. A held prop goes into flight at
 * `release`; an empty-hand throw reports its path for a rehearsed catch. The
 * throw refuses an unreachable release angle or a named prop or implement whose
 * held state cannot supply the release. Choose a reachable angle and take the
 * prop or implement in the throwing hand before the throw.
 */
export interface IAutoMovieMotionHumanThrowObjectParams {
  /** The target to reach on the ballistic path. */
  target: IAutoMovieMotionTarget;

  /**
   * The style; `overarm` when absent. It fixes the release angle, the windup
   * and the trunk's turn and tilt
   * ({@link IAutoMovieMotionHumanThrowObjectForm.Style} gives each style's angle
   * and windup, provisional). The speed follows from the distance and the angle
   * by the range equation, so a farther target is a faster throw. An `underarm`
   * throw releases at the throwing-side hip's height.
   */
  style?: IAutoMovieMotionHumanThrowObjectForm.Style;

  /** The throwing hand; `right` when absent. */
  hand?: AutoMovieHumanSide;

  /**
   * The held prop thrown: it rides the hand to the release, then flies from it
   * (`IAutoMovieMotionHumanActionPlan.launches`). The empty hand throws when
   * absent, as before.
   */
  prop?: string;

  /**
   * The release angle above the horizontal, degrees; the style's when absent
   * (`throwObjectForm.ANGLE`). A target the angle cannot reach is refused.
   */
  angle?: number;

  /**
   * How the prop turns in flight (`IAutoMovieProjectile.attitude`): along its
   * velocity for a javelin; `turns` for a knife, whose spin the act chooses
   * (`throwObjectLever.spin`); its release rotation kept when absent.
   */
  attitude?:
    | IAutoMovieProjectile.IAttitude
    | IAutoMovieMotionHumanThrowObjectLever.ITurns;

  /**
   * The implement held in the throwing hand that lengthens the arm: a sling, an
   * atlatl. The thrown prop leaves from its working point, and the launch is
   * the lever's (`throwObjectLever`). The hand throws when absent.
   */
  implement?: IAutoMovieMotionHumanThrowObjectLever.IImplement;

  /**
   * How the throw prepares and recovers. `pace` retimes the free movement. The
   * acceleration and release windows follow the planned trajectory and keep
   * their time. A nonzero manner `variation` uses the action's seed; the launch
   * still passes through the target at the requested angle.
   */
  manner?: IAutoMovieMotionManner;
}
