import type { IAutoMovieVector3 } from "../geometry/IAutoMovieVector3";
import type { AutoMovieHumanoidBone } from "../skeleton/AutoMovieHumanoidBone";

/**
 * Included angles and a centre-of-mass position in the whole-body fit. These
 * are relationships of the displayed body, rather than a bone moved as a
 * substitute for them. The sprint set needs its knee, hip and centre
 * constrained together with its four supports.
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
    degrees: Degrees;
    /** Price per milliradian missed; the fit's price when absent. */
    price?: number;
  }

  /** A desired included angle: one exact value or an inclusive range. */
  export type Degrees = IExactDegrees | IRangeDegrees;

  /** One exact included angle. */
  export interface IExactDegrees {
    /** Discriminant of the exact angle. */
    type: "exact";

    /** The desired included angle, degrees in (0, 180). */
    value: number;

    /** Never present: an exact angle has no lower bound. */
    minimum?: never;

    /** Never present: an exact angle has no upper bound. */
    maximum?: never;
  }

  /** An inclusive range of included angles. */
  export interface IRangeDegrees extends IRange {
    /** Discriminant of the angle range. */
    type: "range";

    /** Never present: a range states no exact value. */
    value?: never;
  }

  /** Ordered inclusive angle bounds, each strictly between 0 and 180 degrees. */
  export interface IRange {
    readonly minimum: number;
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
    axes?: readonly Axis[];
    /** Price per millimetre missed; the fit's price when absent. */
    price?: number;
  }

  /** One projection axis a centre goal holds. */
  export type Axis = ICardinalAxis | IDirectionAxis;

  /** A world coordinate axis. */
  export interface ICardinalAxis {
    /** Discriminant of a world coordinate axis. */
    type: "axis";

    /** The world axis held. */
    axis: "x" | "y" | "z";

    /** Never present: a cardinal axis states no direction. */
    direction?: never;
  }

  /** An arbitrary world direction, normalized by the reading. */
  export interface IDirectionAxis {
    /** Discriminant of a world direction. */
    type: "direction";

    /** The finite nonzero world direction held. */
    direction: IAutoMovieVector3;

    /** Never present: a direction names no world axis. */
    axis?: never;
  }
}
