import type { IAutoMovieVector3 } from "../geometry/IAutoMovieVector3";
import type { IAutoMovieMotionContactFreedom } from "./IAutoMovieMotionContactFreedom";
import type { IAutoMovieMotionFrameTarget } from "./IAutoMovieMotionFrameTarget";
import type { IAutoMovieMotionHumanEffector } from "./IAutoMovieMotionHumanEffector";
import type { IAutoMovieMotionHumanPhases } from "./IAutoMovieMotionHumanPhases";

/**
 * Contracts of an effector moved along a path (`AutoMovieMotionHumanTrace`):
 * writing, wiping, sawing, stirring, a sleeve drawn along an arm.
 */
export namespace IAutoMovieMotionHumanTrace {
  /** A path: points joined in order, or a circle. */
  export type Path = IPolyline | ICircle;

  /** Points visited in order, metres in the path's frame (3-D). */
  export interface IPolyline {
    type: "polyline";
    /** The points, metres in the frame. */
    points: readonly IAutoMovieVector3[];
  }

  /** A circle in the frame's XZ plane, about its origin. */
  export interface ICircle {
    type: "circle";
    /**
     * The radius, metres, or half a site's aperture read at the path's start
     * (a pot's rim).
     */
    radius: number | IRadius;
    /**
     * Where the circle starts: the point nearest the performer, or an angle in
     * degrees from the frame's +X toward +Z; `near` when absent.
     */
    start?: "near" | number;
  }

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

    /** How far a pen-up segment lifts off the surface, metres; none when absent. */
    lift?: number;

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
}
