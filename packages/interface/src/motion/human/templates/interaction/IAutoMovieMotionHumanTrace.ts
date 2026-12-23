import type { AutoMovieHumanSide } from "../../../../human/anatomy/AutoMovieHumanSide";
import type { IAutoMovieMotionContactFreedom } from "../../../contact/IAutoMovieMotionContactFreedom";
import type { IAutoMovieMotionFrameTarget } from "../../../frame/IAutoMovieMotionFrameTarget";
import type {
  IAutoMovieMotionFrameTargetSite,
} from "../../../frame/IAutoMovieMotionFrameTargetSite";
import type { IAutoMovieMotionHumanReach } from "../../reach/IAutoMovieMotionHumanReach";
import type { IAutoMovieMotionHumanPhases } from "../../timing/IAutoMovieMotionHumanPhases";
import type { IAutoMovieMotionHumanPhasesDefault } from "../../timing/IAutoMovieMotionHumanPhasesDefault";
import type { IAutoMovieMotionHumanEffector } from "./IAutoMovieMotionHumanEffector";
import type { IAutoMovieMotionHumanTraceCircle } from "./IAutoMovieMotionHumanTraceCircle";
import type { IAutoMovieMotionHumanTracePolyline } from "./IAutoMovieMotionHumanTracePolyline";
import type { IAutoMovieMotionHumanTraceRebound } from "./IAutoMovieMotionHumanTraceRebound";

/**
 * Contracts of an effector moved along a path (`AutoMovieMotionHumanTrace`):
 * writing, wiping, sawing, stirring, a sleeve drawn along an arm.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export namespace IAutoMovieMotionHumanTrace {
  /** A straight index-pad swipe over a named screen. */
  export interface ISwipe<Instant extends string> {
    /** The action's phase clock. */
    phases: IAutoMovieMotionHumanPhases<Instant>;

    /** Contact opening and closing instants, in that order. */
    at: readonly [start: Instant, end: Instant];

    /** Optional instants to begin the approach and finish withdrawing. */
    travel?: readonly [approach: Instant, withdrawn: Instant];

    /** The free hand that swipes. */
    side: AutoMovieHumanSide;

    /** A named surface affordance of a prop, held or standing. */
    screen: IAutoMovieMotionFrameTargetSite & { entity: string };

    /**
     * Where the pad lands along the affordance's +X, as a share of its width
     * from its centre.
     * @minimum -0.5
     * @maximum 0.5
     */
    from: number;

    /**
     * Where the pad leaves, measured as `from`.
     * @minimum -0.5
     * @maximum 0.5
     */
    to: number;
  }

  /** A path: points joined in order, a circle, or points struck with a rebound between them. */
  export type IPath =
    | IAutoMovieMotionHumanTracePolyline
    | IAutoMovieMotionHumanTraceCircle
    | IAutoMovieMotionHumanTraceRebound;

  /** A radius read from a site: half its affordance's aperture. */
  export interface IRadius {
    /** The site. */
    site: IAutoMovieMotionFrameTargetSite;
    /** What is read: the aperture's half. */
    measure: "radius";
  }

  /**
   * An effector moved along a path over a window.
   *
   * Use it for a held tool's tip with a held effector: a conductor's beat
   * figure timed by `ratios`, a pen, a bow's hair along a string. Give `speed`
   * to size the window with `AutoMovieMotionHumanTrace.length`.
   * Use it for a touchscreen swipe with a fingertip pad and a slab `contact`.
   *
   * @template Instant The instants the phases name.
   */
  export interface IAlong<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > {
    /** The act's phases. */
    phases: IAutoMovieMotionHumanPhases<Instant>;

    /** The point that follows the path: a hand surface, or a held prop's site. */
    effector: IAutoMovieMotionHumanEffector;

    /** The path. */
    path: IPath;

    /**
     * The frame of the path, read throughout the trace. A held tool keeps
     * its material site's rotation relative to this frame at trace entry,
     * except for turns explicitly freed by the contact. Follow the path
     * with the site itself under the same grip.
     */
    frame: IAutoMovieMotionFrameTarget;

    /**
     * Closed interval of required surface contact within the trace. The
     * approach and lift outside it still follow the path. Refuse missing,
     * reversed or out-of-range instants. Without an interval, a declared
     * contact spans the trace and a free path carries no contact claim.
     */
    touch?: readonly [start: Instant, end: Instant];

    /**
     * Freedom at the contact, such as a slab for wiping. Without a freedom
     * the tool retains its entered turn even during a declared touch.
     */
    contact?: IAutoMovieMotionContactFreedom;

    /** The instant the effector starts along the path. */
    start: Instant;

    /** The instant it reaches the path's end. */
    end: Instant;

    /**
     * The share of the window, 0 to 1 and increasing, at which each of a
     * polyline's points is passed (a beat figure on its beats). A hand trace
     * requires a window that meets the hand's rate limits. When absent, a
     * hand uses its rate-limited timing and a tool uses constant path speed.
     */
    ratios?: readonly number[];

    /**
     * The instant each of a polyline's points is passed, in order, instead of
     * `ratios` (a needle point at its entry, below the cloth and out again).
     */
    times?: readonly Instant[];

    /**
     * The elbow's bend along the path. The opening bend supplies the hint
     * when absent. A hand-surface trace keeps the rule on the arm that
     * displays the contact, subject to reach and clearance.
     */
    elbow?: IAutoMovieMotionHumanReach.IElbow;

    /**
     * The pace along the path, metres per second: the action's own cited pace,
     * or a default the compiler reads. It sizes the phase that takes its
     * length from this trace (`AutoMovieMotionHumanTrace.length`).
     *
     * @exclusiveMinimum 0
     */
    speed?: number | IAutoMovieMotionHumanPhasesDefault;
  }

  /** How long a path takes at a pace (`AutoMovieMotionHumanTrace.length`). */
  export interface ILength {
    /** The path. */
    path: IPath;
    /**
     * Its frame, read at the action's start for a circle's site radius and
     * its `near` start.
     */
    frame: IAutoMovieMotionFrameTarget;
    /**
     * The pace along the path, metres per second, positive: the law's own
     * cited pace, since a pen writing and a cloth wiping trace paths at
     * speeds an order of magnitude apart.
     *
     * @exclusiveMinimum 0
     */
    speed: number;
  }
}
