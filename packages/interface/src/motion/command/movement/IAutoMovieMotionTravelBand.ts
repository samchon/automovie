import type { IAutoMovieVector3 } from "../../../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieMotionFixture } from "../../entity/prop/IAutoMovieMotionFixture";

/**
 * A closed loop of treads running at one speed with its handrails coupled to
 * it. It publishes the `tread` cycle, one turn per pitch.
 *
 * @todo Waits for the engine to drive a joint by a track, a law of time,
 *   another coordinate or its own dynamics. Then that source of a joint
 *   replaces this type.
 */
export interface IAutoMovieMotionTravelBand {
  /** The running loop. */
  readonly type: "band";

  /** The prismatic link whose value is the loop's travel. */
  readonly link: string;

  /** The closed path through the treads' top centres, in the entity's frame. */
  readonly path: readonly IAutoMovieVector3[];

  /**
   * The working run's inclination, degrees from level.
   *
   * @minimum 0
   */
  readonly incline: number;

  /**
   * The tread pitch along the loop, metres.
   *
   * @exclusiveMinimum 0
   */
  readonly pitch: number;

  /**
   * Metres per second.
   *
   * @exclusiveMinimum 0
   */
  readonly speed: number;

  /** Whether it runs the path's way or against it. */
  readonly direction: 1 | -1;

  /** The film second at which each station holds the tread named by it. */
  readonly epoch: number;

  /** The handrails; none when absent. */
  readonly rails?: readonly IAutoMovieMotionFixture.IRail[];

  /** The greatest speed up to each incline, flattest first; none when absent. */
  readonly ratings?: readonly IAutoMovieMotionTravelBand.IRating[];
}

/** Ratings of {@link IAutoMovieMotionTravelBand}. */
export namespace IAutoMovieMotionTravelBand {
  /** The speed admitted up to an incline. */
  export interface IRating {
    /** Degrees from level. */
    readonly incline: number;

    /** Metres per second. */
    readonly speed: number;
  }
}
