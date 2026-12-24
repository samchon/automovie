import type { AutoMovieHumanSide } from "../../../../human/anatomy/AutoMovieHumanSide";
import type { IAutoMovieMotionHumanEnvironmentRecoverySlip } from "./IAutoMovieMotionHumanEnvironmentRecoverySlip";
import type { IAutoMovieMotionHumanEnvironmentRecoveryTrip } from "./IAutoMovieMotionHumanEnvironmentRecoveryTrip";

/**
 * An authored environmental interruption of a walk: a swinging toe meets a
 * named fixed object, or a bearing sole exceeds the friction of its staged
 * surface. The walk is cut at that instant and continues into a capture step, a
 * braced rail catch or the ordinary fall, on the same clock.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export namespace IAutoMovieMotionHumanEnvironmentRecovery {
  /** A fixed bar that receives the actor's hand as support. */
  export interface IRail {
    /** Subject of the fixed rail prop. */
    prop: string;

    /** Id of its `bar` affordance. */
    point: string;

    /** The hand that braces on the bar. */
    hand: AutoMovieHumanSide;
  }

  /**
   * The filmed resolution of the lost support: `auto` lets the perturbation law
   * choose, `step` and `fall` require that response, and `rail` braces a hand
   * on the named bar.
   */
  export type Outcome = "auto" | "step" | "fall" | "rail";

  /** Parameters: a trip or a slip. */
  export type IParams =
    | IAutoMovieMotionHumanEnvironmentRecoveryTrip
    | IAutoMovieMotionHumanEnvironmentRecoverySlip;
}
