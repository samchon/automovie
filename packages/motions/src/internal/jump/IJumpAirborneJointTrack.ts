import type { AutoMovieHumanoidBone } from "@automovie/interface";

/**
 * One fixed endpoint joint and its clinical difference, prepared once per
 * flight.
 */
export interface IJumpAirborneJointTrack {
  /**
   * The joint being interpolated.
   */
  bone: AutoMovieHumanoidBone;

  /**
   * Clinical degrees at takeoff.
   */
  from: readonly [number, number, number];

  /**
   * Touchdown minus takeoff, clinical degrees.
   */
  delta: readonly [number, number, number];
}
