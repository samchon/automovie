import type { IAutoMovieTransform } from "../geometry/IAutoMovieTransform";
import type { IAutoMovieVector3 } from "../geometry/IAutoMovieVector3";

/**
 * Data and callback contracts of a conveyor: links carried around a closed
 * path by one band travel, such as escalator treads, moving walkway pallets,
 * a handrail, a chain lift, a ski lift or a tank track.
 *
 * `AutoMovieEngineMotionConveyor.prepare` reads them. Every point of the band
 * is at loop station `(station + travel(t)) mod length`, so all links move
 * together and the band never drifts from its path.
 */
export namespace IAutoMovieMotionConveyor {
  /**
   * Links that keep the conveyor frame's axes, such as level escalator treads
   * and walkway pallets.
   */
  export interface ILevel {
    /** The discriminator. */
    type: "level";
  }

  /**
   * Links that turn with the path: `+Z` along the direction of travel, `+X`
   * along `axis`, and `+Y` their cross product, such as a chain or a track
   * shoe.
   */
  export interface ITangent {
    /** The discriminator. */
    type: "tangent";

    /**
     * The band's lateral axis in the conveyor's frame, unit, perpendicular to
     * every path segment, such as the sprocket axle.
     */
    axis: IAutoMovieVector3;
  }

  /** How the links turn along the path. */
  export type Orientation = ILevel | ITangent;

  /** A conveyor to prepare. */
  export interface IProps {
    /**
     * The closed path's vertices in the conveyor's frame, metres, in the
     * direction of travel; the last joins the first. Round a sprocket by
     * giving its arc as vertices.
     */
    path: readonly IAutoMovieVector3[];

    /**
     * The band's travel at a film second, metres along the path: the integral
     * of the band speed, such as `speed × seconds` for a constant band.
     * Negative runs it backward.
     */
    travel: (seconds: number) => number;

    /** How the links turn along the path. */
    orientation: Orientation;
  }

  /** A prepared conveyor. */
  export interface IPrepared {
    /** The loop's length, metres. */
    length: number;

    /**
     * The frame of the band point that sits at a loop station at zero travel,
     * at a film second, in the conveyor's frame; a pure function of time.
     * Space `n` links at stations `i × length / n`.
     *
     * @param station Metres along the path from its first vertex.
     * @param seconds Film seconds.
     * @returns The band point's frame.
     */
    frame: (station: number, seconds: number) => IAutoMovieTransform;
  }

  /** A prepared conveyor. */
  export interface ISuccess {
    /** The discriminator. */
    success: true;

    /** The prepared conveyor. */
    value: IPrepared;
  }

  /** A conveyor with no loop to run on. */
  export interface IFailure {
    /** The discriminator. */
    success: false;

    /** Which condition the path breaks. */
    reason: string;
  }
}
