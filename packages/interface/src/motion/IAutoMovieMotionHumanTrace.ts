import type { IAutoMovieMotionContactFreedom } from "./IAutoMovieMotionContactFreedom";
import type { IAutoMovieMotionFrameTarget } from "./IAutoMovieMotionFrameTarget";
import type { IAutoMovieMotionHumanEffector } from "./IAutoMovieMotionHumanEffector";
import type { IAutoMovieMotionHumanPhases } from "./IAutoMovieMotionHumanPhases";
import type { IAutoMovieMotionHumanTracePolyline } from "./IAutoMovieMotionHumanTracePolyline";
import type { IAutoMovieMotionHumanTraceCircle } from "./IAutoMovieMotionHumanTraceCircle";

/**
 * Contracts of an effector moved along a path (`AutoMovieMotionHumanTrace`):
 * writing, wiping, sawing, stirring, a sleeve drawn along an arm.
 */
export namespace IAutoMovieMotionHumanTrace {
  /** A path: points joined in order, or a circle. */
  export type Path = IAutoMovieMotionHumanTracePolyline | IAutoMovieMotionHumanTraceCircle;

  /** Alias of {@link IAutoMovieMotionHumanTracePolyline}. */
  export type IPolyline = IAutoMovieMotionHumanTracePolyline;

  /** Alias of {@link IAutoMovieMotionHumanTraceCircle}. */
  export type ICircle = IAutoMovieMotionHumanTraceCircle;

  /** A radius read from a site: half its affordance's aperture. */
  export interface IRadius {
    /** The site. */
    site: IAutoMovieMotionFrameTarget.ISite;
    /** What is read: the aperture's half. */
    measure: "radius";
  }

  /**
   * An effector moved along a path over a window.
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
    path: Path;

    /** The frame the path is expressed in, read at every second. */
    frame: IAutoMovieMotionFrameTarget;

    /**
     * The contact held while tracing (a slab for writing or wiping); none for
     * a passage in free space.
     */
    contact?: IAutoMovieMotionContactFreedom;

    /** The instant the effector starts along the path. */
    from: Instant;

    /** The instant it reaches the path's end. */
    to: Instant;
  }

  /** Where a path starts, as a frame target an approach goal can take. */
  export interface IStart {
    /** The path. */
    path: Path;
    /** Its frame. */
    frame: IAutoMovieMotionFrameTarget;
  }

  /** How long a path takes at a pace (`AutoMovieMotionHumanTrace.length`). */
  export interface ILength {
    /** The path. */
    path: Path;
    /**
     * Its frame, read at the action's start for a circle's site radius and
     * its `near` start.
     */
    frame: IAutoMovieMotionFrameTarget;
    /**
     * The pace along the path, metres per second, positive: the law's own
     * cited pace, since a pen writing and a cloth wiping trace paths at
     * speeds an order of magnitude apart.
     */
    speed: number;
  }
}
