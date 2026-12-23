import type { AutoMovieHumanSide } from "../../../../human/anatomy/AutoMovieHumanSide";
import type { IAutoMovieProjectile } from "../../../../physics/IAutoMovieProjectile";
import type { IAutoMovieMotionTarget } from "../../../target/IAutoMovieMotionTarget";
import type { IAutoMovieMotionHumanThrowObjectForm } from "./IAutoMovieMotionHumanThrowObjectForm";
import type { IAutoMovieMotionHumanThrowObjectLever } from "./IAutoMovieMotionHumanThrowObjectLever";

/**
 * A one-handed throw that releases a held prop toward a target from planted
 * feet.
 *
 * The prop goes into flight at `release`. Take it up in the throwing hand before
 * the throw.
 *
 * It takes no manner. The time to release is the style's, drawn by the thrower's
 * skill and the take's seed.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanThrowObjectParams {
  /** The target to reach on the ballistic path. */
  target: IAutoMovieMotionTarget;

  /**
   * Where the hand releases, the release angle and the time to release, each
   * varied by the thrower's skill and the take; `overarm` when absent. The speed
   * follows from the distance and the angle, so a farther target is a faster
   * throw.
   */
  style?: IAutoMovieMotionHumanThrowObjectForm.Style;

  /**
   * The throwing hand: when absent, the hand that holds `implement` or `prop`,
   * or with neither the performer's dominant hand.
   */
  hand?: AutoMovieHumanSide;

  /**
   * The thrown prop, which rides the hand to the release and then flies; what
   * the throwing hand holds when absent.
   */
  prop?: string;

  /**
   * The nominal release angle above the horizontal, degrees; the style's when
   * absent. The take varies it within the style's spread.
   */
  angle?: number;

  /**
   * How the prop turns in flight: along its velocity for a javelin, `turns` for
   * a knife that arrives after whole half turns. It keeps its release rotation
   * when absent.
   */
  attitude?:
    | IAutoMovieProjectile.IAttitude
    | IAutoMovieMotionHumanThrowObjectLever.ITurns;

  /**
   * The implement held in the throwing hand, whose working point the thrown prop
   * leaves from: a sling, an atlatl. The hand keeps it.
   *
   * Place the target so that the speed it needs is one the implement reaches:
   *
   * - Sling: 32.1 m/s underhand to 43.3 m/s overhand on average. Skov,
   *   Experimental Sling Use (MA thesis, University of Nebraska, 2013), Table 5,
   *   p. 65.
   *   https://digitalcommons.unl.edu/cgi/viewcontent.cgi?article=1032&context=anthrotheses
   * - Atlatl: 16.7 to 28.7 m/s, typical and hard throws by seven atlatlists.
   *   Pettigrew, The Ballistics of Archaic North American Atlatls and Darts (MA
   *   thesis, University of Arkansas, 2015), Table 2, p. 25.
   *   https://scholarworks.uark.edu/context/etd/article/2168/viewcontent/Pettigrew_uark_0011O_11678.pdf
   */
  implement?: IAutoMovieMotionHumanThrowObjectLever.IImplement;
}
