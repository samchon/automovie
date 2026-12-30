import type { IAutoMovieModelAnchor } from "../model/declaration/IAutoMovieModelAnchor";
import type { IAutoMoviePartFrame } from "./IAutoMoviePartFrame";

/**
 * Authored rigid frame oriented by ordered elemental rotations about its own axes, without
 * quaternion algebra.
 *
 * Each turn is applied in written order about the frame's current right-handed axis
 * (intrinsic composition `q = q_1 * q_2 * ... * q_n`), counterclockwise seen from the tip
 * of the positive axis. An empty list leaves the frame aligned with its enclosing frame.
 */
export interface IAutoMoviePartFrameTurns {
  readonly type: "turns";

  /** Origin translation `[x, y, z]` in metres in the enclosing frame. */
  readonly xyz: readonly [number, number, number];

  /** Ordered intrinsic rotations. Empty leaves orientation at identity. */
  readonly turns: readonly (
    | IAutoMoviePartFrameTurns.ITurn
    | IAutoMoviePartFrameTurns.IProjection
    | IAutoMoviePartFrameTurns.IUntil
  )[];
}

export namespace IAutoMoviePartFrameTurns {
  /** One elemental right-handed turn about a coordinate axis. */
  export interface ITurn {
    /** Axis of rotation in the current frame. */
    readonly axis: "x" | "y" | "z";

    /** Rotation angle in degrees, counterclockwise seen from the positive axis tip. */
    readonly degrees: number;

    /** An explicit angle needs no target. */
    readonly projection?: never;
    readonly until?: never;
  }

  /**
   * Set an inclination by the signed projection of a segment perpendicular
   * to the turn axis onto its own direction before the turn. This sets the
   * frame at rest and imposes no constraint on later motion.
   */
  export interface IProjection {
    /** Axis of rotation in the current frame. */
    readonly axis: ITurn["axis"];

    /**
     * Length of the segment in metres.
     *
     * @exclusiveMinimum 0
     */
    readonly length: number;

    /** Signed length along the initial direction in metres, from `-length` to `length`. */
    readonly projection: number;

    /**
     * Choose the turn from 0 to 180 degrees or from 0 to -180 degrees.
     * Positive is counterclockwise seen from the positive axis tip.
     */
    readonly sense: "positive" | "negative";

    /** The projection determines the angle. */
    readonly degrees?: never;
    readonly until?: never;
  }

  /** Turn a point onto a plane at rest, leaving later motion free. */
  export interface IUntil {
    /** Axis through the current origin, in the frame just before this turn. */
    readonly axis: ITurn["axis"];

    /** The point moves and the plane stays fixed in that same frame. */
    readonly until: {
      /** Position before the turn, in metres. */
      readonly point: IAutoMoviePartFrame["xyz"];

      /** Plane through this origin, normal to its `+Y`. */
      readonly plane: IAutoMoviePartFrame;

      /**
       * Allowed angles in degrees. Choose the smallest absolute turn that
       * reaches the plane, or the nearest approach within these limits.
       * Without limits, take the shortest turn and report an unreachable plane.
       */
      readonly within?: Readonly<IAutoMovieModelAnchor.ITurns>;
    };

    /** The plane determines the angle. */
    readonly degrees?: never;
    readonly projection?: never;
  }
}
