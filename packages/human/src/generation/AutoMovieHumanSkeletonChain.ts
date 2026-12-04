import type {
  AutoMovieVector3Tuple,
  IAutoMovieLoftChain,
} from "@automovie/interface";

import * as implementation from "../internal/kinematics/humanSkeletonChain";

/**
 * How the skeleton reads the chains it stands in: a chain's first and last
 * stations, its axis point clamped into it, its girth radius at a station,
 * the mean height of a ring, and the point arithmetic these use, in
 * calibration millimetres.
 */
export namespace AutoMovieHumanSkeletonChain {
  /** Phases sampling a section for perimeters and extremities. */
  export const PHASES = implementation.PHASES;

  /** Samples of a ring's arc. */
  export const RING = implementation.RING;

  /** First station of a chain. */
  export function start(chain: IAutoMovieLoftChain): number {
    return implementation.start(chain);
  }

  /** Last station of a chain. */
  export function stop(chain: IAutoMovieLoftChain): number {
    return implementation.stop(chain);
  }

  /** Axis point at a station, clamped into the chain. */
  export function axis(
    chain: IAutoMovieLoftChain,
    s: number,
  ): AutoMovieVector3Tuple {
    return implementation.axis(chain, s);
  }

  /** Axis point at a chain end. */
  export function end(
    chain: IAutoMovieLoftChain,
    which: "top" | "bottom",
  ): AutoMovieVector3Tuple {
    return implementation.end(chain, which);
  }

  /** Girth radius, perimeter / 2pi, of the section at a station clamped into the chain. */
  export function girth(chain: IAutoMovieLoftChain, s: number): number {
    return implementation.girth(chain, s);
  }

  /** Mean height of a ring. */
  export function level(ring: AutoMovieVector3Tuple[]): number {
    return implementation.level(ring);
  }

  /** Mean of one coordinate of points. */
  export function mean(points: AutoMovieVector3Tuple[], c: number): number {
    return implementation.mean(points, c);
  }

  /** Euclidean distance. */
  export function distance(
    a: AutoMovieVector3Tuple,
    b: AutoMovieVector3Tuple,
  ): number {
    return implementation.distance(a, b);
  }

  /** Linear interpolation a + (b - a) t. */
  export function lerp(
    a: AutoMovieVector3Tuple,
    b: AutoMovieVector3Tuple,
    t: number,
  ): AutoMovieVector3Tuple {
    return implementation.lerp(a, b, t);
  }
}
