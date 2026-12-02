import type { IAutoMovieCrowdAgent } from "./IAutoMovieCrowdAgent";

/**
 * Plan-time floor steering inputs and retained trajectory readers.
 * AutoMovieEngineMotionCrowd.steer admits positive agent radii and desired
 * speeds and nonempty goals; integrateMotionTrajectory admits the interval and
 * step for a nonempty crowd. Other geometry and law ranges remain caller
 * obligations.
 */
export namespace IAutoMovieSteerCrowd {
  /** What a pass is planned from. */
  export interface IProps {
    /**
     * Borrowed agents in reporting order; empty input returns empty trajectories and
     * contacts without running interval admission. Do not mutate agents during
     * planning.
     */
    agents: readonly IAutoMovieCrowdAgent[];

    /** What they steer round; none when absent. */
    obstacles?: readonly IAutoMovieCrowdAgent.IObstacle[];

    /** The first film second. */
    start: number;

    /** The last film second, after ifromi. */
    end: number;

    /**
     * The integrator's step, seconds;
     * AutoMovieEngineMotionTrajectory.integrateMotionTrajectoryStep() when
     * absent.
     */
    step?: number;

    /**
     * The law's relaxation time and horizon, seconds; iRELAXATIONi and
     * iHORIZONi when absent.
     */
    law?: IPropsLaw;

    /**
     * Escape-panic contact forces (Helbing, Farkas and Vicsek 2000, Nature
     * 407:487); none when absent.
     *
     * @todo Not implemented: the pass does not read it yet.
     */
    panic?: IPanic;
  }

  /** Body contact between people pressed together. */
  export interface IPanic {
    /** The push against overlap, per second squared, not negative. */
    body: number;

    /** The sliding friction at overlap, per metre second, not negative. */
    friction: number;

    /** The speed everyone wants while panicking, metres per second. */
    speed: number;

    /** The film second the panic begins; the pass's first when absent. */
    start?: number;
  }

  /** The law object of {@link IProps}. */
  export type IPropsLaw = {
    /**
     * Positive finite response time in seconds for desired-velocity relaxation;
     * defaults to 0.5 seconds when law is absent. Not range-checked here.
     */
    relaxation: number;
    /**
     * Positive finite anticipation horizon in seconds for avoidance; defaults
     * to 3 seconds when law is absent. Not range-checked here.
     */
    horizon: number;
  };

  /** A planned pass. */
  export interface IResult {
    /** Each agent's trajectory, in the order given. */
    trajectories: readonly IAutoMovieCrowdAgent.ITrajectory[];

    /**
     * Overlaps observed at two consecutive trajectory knots, in detection
     * order, carrying their first knot's time and depth. The array is not
     * globally sorted by onset.
     */
    contacts: readonly IAutoMovieCrowdAgent.IContact[];
  }
}
