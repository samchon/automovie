import type { IAutoMovieSweepSection } from "./IAutoMovieSweepSection";

/**
 * Closed mixed-degree 2D sketch section in local section metres.
 *
 * The loop is a chain of lines, rational quadratic conics and cubic Beziers.
 * Rational quadratic evaluation follows Piegl and Tiller, *The NURBS Book*
 * (1997) Ch. 1.4 with a strictly positive weight; a quarter circle uses
 * `weight = cos(pi / 4)`. Segment `i` ends at the start of segment `(i + 1) % n`;
 * closure is checked within `1e-9` m to admit floating-point round-off without
 * inventing a geometric tolerance. Sharpness tags follow OpenSubdiv
 * `Sdc::Crease` (`opensubdiv/sdc/crease.h`): a value from 0 to 10 decays by one
 * per subdivision level, 10 or `Infinity` is permanently sharp, and
 * fractional values blend the smooth and sharp rules.
 */
export interface IAutoMovieSweepSectionSketch {
  /** Selects mixed-degree sketch section evaluation. */
  type: "sketch";

  /**
   * Segments in boundary order, at least one, each ending where the next
   * starts and the last ending at the first's start.
   *
   * @minItems 1
   */
  segments: readonly IAutoMovieSweepSectionSketch.ISegment[];

  /**
   * Parameter allocation around the loop: `arcLength` by cumulative segment
   * length (default) or `segment` by equal segment shares.
   */
  parameterization?: "arcLength" | "segment";
}

/** Segment, sharpness and sample records for mixed-degree sketch sections. */
export namespace IAutoMovieSweepSectionSketch {
  /** One endpoint or control point in section metres. */
  export type IPoint = IAutoMovieSweepSection.IPoint;

  /** One mixed-degree piece of a sketch loop. */
  export type ISegment = ILine | IConic | ICubic;

  /**
   * Exact line segment from `p0` to `p1`.
   *
   * Sharpness is the knot sharpness at the segment's start. Absence means
   * smooth (`0`).
   */
  export interface ILine {
    /** Selects a straight segment. */
    readonly kind: "line";

    /** Start point, metres. */
    readonly p0: IPoint;

    /** End point, metres. */
    readonly p1: IPoint;

    /**
     * Sharpness at the start knot: 0 smooth, (0, 10] semi-sharp, 10 or
     * `Infinity` permanently sharp.
     *
     * @minimum 0
     */
    readonly startSharpness?: number;
  }

  /**
   * Rational quadratic conic from `p0` to `p2` through control `p1`.
   *
   * Sharpness is the knot sharpness at the segment's start. Absence means
   * smooth (`0`).
   */
  export interface IConic {
    /** Selects a rational quadratic segment. */
    readonly kind: "conic";

    /** Start point, metres. */
    readonly p0: IPoint;

    /** Middle control point, metres. */
    readonly p1: IPoint;

    /** End point, metres. */
    readonly p2: IPoint;

    /**
     * Strictly positive finite rational weight; `cos(theta / 2)` gives an exact
     * circular arc of included angle `theta`.
     *
     * @exclusiveMinimum 0
     */
    readonly weight: number;

    /**
     * Sharpness at the start knot: 0 smooth, (0, 10] semi-sharp, 10 or
     * `Infinity` permanently sharp.
     *
     * @minimum 0
     */
    readonly startSharpness?: number;
  }

  /**
   * Cubic Bezier from `p0` to `p3` through controls `p1` and `p2`.
   *
   * Sharpness is the knot sharpness at the segment's start. Absence means
   * smooth (`0`).
   */
  export interface ICubic {
    /** Selects a cubic Bezier segment. */
    readonly kind: "cubic";

    /** Start point, metres. */
    readonly p0: IPoint;

    /** First control point, metres. */
    readonly p1: IPoint;

    /** Second control point, metres. */
    readonly p2: IPoint;

    /** End point, metres. */
    readonly p3: IPoint;

    /**
     * Sharpness at the start knot: 0 smooth, (0, 10] semi-sharp, 10 or
     * `Infinity` permanently sharp.
     *
     * @minimum 0
     */
    readonly startSharpness?: number;
  }

  /**
   * One exact sample of a sketch section at a loop parameter.
   *
   * `x` and `y` are section metres. `dx` and `dy` are the exact derivative
   * with respect to the loop parameter `v` over `[0, 1)`, including the
   * segment-to-loop chain rule. `sharpness` is the start-knot sharpness of the
   * segment containing `v`.
   */
  export interface ISample {
    /** Section X, metres. */
    readonly x: number;

    /** Section Y, metres. */
    readonly y: number;

    /** Derivative dX / dv, metres per loop turn. */
    readonly dx: number;

    /** Derivative dY / dv, metres per loop turn. */
    readonly dy: number;

    /** Start-knot sharpness of the containing segment. */
    readonly sharpness: number;
  }
}
