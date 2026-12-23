import type { IAutoMovieVector3 } from "../../../../geometry/primitive/IAutoMovieVector3";
import type { AutoMovieHumanoidBone } from "../../../../skeleton/AutoMovieHumanoidBone";
import type { IAutoMovieMotionHumanFitGoalsCardinalAxis } from "./IAutoMovieMotionHumanFitGoalsCardinalAxis";
import type { IAutoMovieMotionHumanFitGoalsDirectionAxis } from "./IAutoMovieMotionHumanFitGoalsDirectionAxis";
import type { IAutoMovieMotionHumanFitGoalsExactDegrees } from "./IAutoMovieMotionHumanFitGoalsExactDegrees";
import type { IAutoMovieMotionHumanFitGoalsRangeDegrees } from "./IAutoMovieMotionHumanFitGoalsRangeDegrees";

/**
 * Included angles and a centre-of-mass position in the whole-body fit. These
 * are relationships of the displayed body, rather than a bone moved as a
 * substitute for them. The sprint set needs its knee, hip and centre
 * constrained together with its four supports.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export namespace IAutoMovieMotionHumanFitGoals {
  /**
   * An unsigned included angle or inclusive range of angles, strictly between
   * zero and 180 degrees. A solve needs a noncollinear starting configuration
   * for its analytic derivative; collinear or coincident rays are reported
   * explicitly.
   */
  export interface IAngle {
    /** First endpoint, vertex, second endpoint. */
    points: readonly [
      IAutoMovieMotionHumanFitGoals.Landmark,
      IAutoMovieMotionHumanFitGoals.Landmark,
      IAutoMovieMotionHumanFitGoals.Landmark,
    ];
    /** Desired included angle or ordered inclusive bounds, degrees in (0, 180). */
    degrees: IDegrees;
    /** Price per milliradian missed; the fit's price when absent. */
    price?: number;
  }

  /** A desired included angle: one exact value or an inclusive range. */
  export type IDegrees =
    | IAutoMovieMotionHumanFitGoalsExactDegrees
    | IAutoMovieMotionHumanFitGoalsRangeDegrees;

  /** Ordered inclusive angle bounds, each strictly between 0 and 180 degrees. */
  export interface IRange {
    /** The lower bound, degrees. */
    readonly minimum: number;

    /** The upper bound, degrees; not below `minimum`. */
    readonly maximum: number;
  }

  /**
   * The arithmetic mean of one or more bone-carried points: a joint or, for
   * example, the midpoint of the two shoulders.
   */
  export type Landmark = readonly [
    IAutoMovieMotionHumanFitGoals.IPoint,
    ...IAutoMovieMotionHumanFitGoals.IPoint[],
  ];

  /** One point carried by a bone. */
  export interface IPoint {
    /** The bone carrying the point. */
    bone: AutoMovieHumanoidBone;
    /** Metres in that bone's frame; its origin when absent. */
    point?: IAutoMovieVector3;
  }

  /** A world position of the body's segmental centre of mass. */
  export interface ICentre {
    /** Desired world metres, finite on every axis. */
    point: IAutoMovieVector3;
    /**
     * Projection axes held: world axes or finite nonzero world directions,
     * normalized by the reading; all three world axes when absent.
     */
    axes?: readonly IAxis[];
    /** Price per millimetre missed; the fit's price when absent. */
    price?: number;
  }

  /** One projection axis a centre goal holds. */
  export type IAxis =
    | IAutoMovieMotionHumanFitGoalsCardinalAxis
    | IAutoMovieMotionHumanFitGoalsDirectionAxis;
}
