import type { IAutoMovieSteerCrowd, IAutoMovieVector3 } from "@automovie/interface";

import { pendingKernel } from "../internal/pendingKernel";
import type { IAutoMovieEngineMotionPlan } from "./IAutoMovieEngineMotionPlan";
import type { IAutoMovieEnginePrepared } from "./IAutoMovieEnginePrepared";
import type { IAutoMovieEngineRefusal } from "./IAutoMovieEngineRefusal";
import { SteerAutoMovieCrowdImplementation } from "./internal/SteerAutoMovieCrowdImplementation";

/** Public crowd steering operations for Engine Motion. */
export namespace AutoMovieEngineMotionCrowd {
  /** Relaxation time of the driving term, seconds. */
  export const RELAXATION: number =
    SteerAutoMovieCrowdImplementation.RELAXATION;
  /** Interaction horizon, seconds. */
  export const HORIZON: number = SteerAutoMovieCrowdImplementation.HORIZON;
  /** Energy scale, square metres per second squared. */
  export const K: number = SteerAutoMovieCrowdImplementation.K;
  /** Largest steering push, metres per second squared. */
  export const CAP: number = SteerAutoMovieCrowdImplementation.CAP;
  /** Neighbourhood distance used for heading alignment, metres. */
  export const NEIGHBOURHOOD: number =
    SteerAutoMovieCrowdImplementation.NEIGHBOURHOOD;
  /** Desired travel time ahead of the nearest goal, seconds. */
  export const LOOKAHEAD: number = SteerAutoMovieCrowdImplementation.LOOKAHEAD;
  /** Desired arrival relaxation time, seconds. */
  export const ARRIVAL: number = SteerAutoMovieCrowdImplementation.ARRIVAL;
  /** Maximum speed multiplier when an agent gives none. */
  export const MAXIMUM: number = SteerAutoMovieCrowdImplementation.MAXIMUM;

  /**
   * Plan trajectories for a crowd while agents anticipate nearby agents and
   * obstacles.
   *
   * @param props The agents, obstacles and planning interval.
   * @returns Each agent's trajectory and predicted contacts.
   */
  export function steer(
    props: IAutoMovieSteerCrowd.IProps,
  ): IAutoMovieSteerCrowd.IResult {
    return SteerAutoMovieCrowdImplementation.steerCrowd(props);
  }

  /** One animal of a flock. */
  export interface IFlockAgent {
    /** Where it starts, world metres. */
    at: IAutoMovieVector3;

    /** Its velocity then, metres per second, nonzero. */
    velocity: IAutoMovieVector3;
  }

  /** What everyone in a flock does. */
  export interface IFlock {
    /** The animals, at least one. */
    agents: readonly IFlockAgent[];

    /** Metres within which an animal moves away from the others. */
    repulsion: number;

    /** Metres within which it turns the way they go, at least `repulsion`. */
    orientation: number;

    /** Metres within which it moves toward them, at least `orientation`. */
    attraction: number;

    /** The angle it sees over, degrees, above 0 to 360. */
    vision: number;

    /** The speed it flies or swims, metres per second, positive. */
    speed: number;

    /** The fastest it turns, degrees per second, positive. */
    turn: number;

    /** The spread of its heading's noise, degrees, not negative. */
    noise: number;

    /** Where the flock heads at a film second, world metres; nowhere absent. */
    goal?: (seconds: number) => IAutoMovieVector3;

    /** The goal's weight against the others, 0 to 1; 0.5 when absent. */
    lead?: number;

    /** Spheres it avoids; none when absent. */
    obstacles?: readonly IFlockObstacle[];

    /** The lowest world height flown; unlimited when absent. */
    floor?: number;

    /** The highest world height; unlimited when absent. */
    ceiling?: number;

    /** The first film second. */
    from: number;

    /** The last film second, after `from`. */
    to: number;

    /** Seconds between the planned keys; 0.1 when absent. */
    step?: number;

    /** The seed of the noise; equal seeds give equal flocks. */
    seed: string;
  }

  /** A sphere a flock avoids. */
  export interface IFlockObstacle {
    /** Its centre at a film second, world metres. */
    centre: (seconds: number) => IAutoMovieVector3;

    /** Its radius, metres, positive. */
    radius: number;

    /** Metres beyond it at which animals flee it as a predator; 0 absent. */
    fear?: number;
  }

  /** A planned flock. */
  export interface IFlockPlan {
    /** Each animal's motion, in the agents' order. */
    agents: readonly IAutoMovieEngineMotionPlan[];

    /** How aligned the flock is at a film second, 0 to 1. */
    polarization: (seconds: number) => number;

    /** How much it turns about its centre at a film second, 0 to 1. */
    milling: (seconds: number) => number;
  }

  /** Why a flock is refused. */
  export type FlockRefusal = "agents" | "zones" | "speed" | "seconds";

  /**
   * Plans a flock, a school or a swarm in three dimensions.
   *
   * Use it for birds, fish and insects. For people on a floor use `steer`. The
   * seed draws each animal's heading noise; skill changes nothing.
   *
   * A wide `orientation` zone gives a flock that flies together, and a narrow
   * one a mill or a swarm. `polarization` and `milling` report which.
   *
   * Follows Couzin, Krause, James, Ruxton and Franks 2002, "Collective memory
   * and spatial sorting in animal groups", J. Theor. Biol. 218:1.
   *
   * @param props The animals, their zones and the window.
   * @returns The flock, or a refusal: `agents` (axis `agents`) for none: give
   *   one; `zones` (axis `orientation` or `attraction`) out of order: use one
   *   in `feasible`; `speed` (axis `speed` or `turn`) not positive: give one
   *   that is; `seconds` (axis `to`) not after `from`: move it later.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function flock(
    props: IFlock,
  ): IAutoMovieEnginePrepared<IFlockPlan> | IAutoMovieEngineRefusal<FlockRefusal> {
    return pendingKernel("AutoMovieEngineMotionCrowd.flock", [props]);
  }
}
