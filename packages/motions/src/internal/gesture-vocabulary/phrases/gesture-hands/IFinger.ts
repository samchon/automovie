import type { AutoMovieHumanoidBone } from "@automovie/interface";

/**
 * One finger joint's working and relaxed angles, and whether it takes a
 * stroke's extra curl.
 */
export interface IFinger {
  /**
   * The digit joint receiving its fresh output triple.
   */
  bone: AutoMovieHumanoidBone;

  /**
   * Working clinical angles, degrees.
   */
  at: readonly [number, number, number];

  /**
   * Relaxed clinical angles, degrees.
   */
  relaxed: readonly [number, number, number];

  /**
   * Whether this non-emblem finger accepts the stroke's extra flexion.
   */
  curls: boolean;
}
