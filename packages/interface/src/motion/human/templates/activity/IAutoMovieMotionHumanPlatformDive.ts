import type { IAutoMovieMotionFrameTarget } from "../../../frame/IAutoMovieMotionFrameTarget";
import type { IAutoMovieMotionHumanFlight } from "../locomotion/IAutoMovieMotionHumanFlight";

/**
 * A hands-first dive from a platform or springboard into water
 * (`AutoMovieMotionHumanAerial.dive`).
 *
 * Events: `takeoff`, `apex`, `waterEntry` (decisive), `end`.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export namespace IAutoMovieMotionHumanPlatformDive {
  /** Parameters. */
  export interface IParams {
    /**
     * The level platform the diver stands on: a platform prop
     * (`{ kind: "prop", subject }`) or a horizontal plane at a world height.
     */
    support: NonNullable<IAutoMovieMotionHumanFlight.ITakeoff["support"]>;

    /** The water surface's world height, metres. */
    water: number;

    /** The spot over the water the flight comes down toward, read at the start. */
    to: IAutoMovieMotionFrameTarget;

    /**
     * The root's rise above its take-off height, metres; positive.
     *
     * @exclusiveMinimum 0
     */
    apex: number;

    /**
     * Seconds of the crouch and push before the feet leave; positive.
     *
     * @exclusiveMinimum 0
     */
    push: number;

    /**
     * Knee flexion at the deepest of the crouch, degrees in [0, 130]; 70 when absent.
     *
     * @minimum 0
     * @maximum 130
     */
    depth?: number;

    /** The hands-first entry shape, held from the line-up through the stop. */
    shape: IAutoMovieMotionHumanFlight.AirborneShape;

    /**
     * Seconds the entry shape is held before the hands meet the water; shorter
     * than the flight.
     *
     * @exclusiveMinimum 0
     */
    lineup: number;

    /**
     * Seconds from the entry to the hips' stop under the surface; positive.
     *
     * @exclusiveMinimum 0
     */
    stop: number;
  }
}
