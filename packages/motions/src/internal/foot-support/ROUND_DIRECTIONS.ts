import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * The horizontal directions a round collider's outline is read along, every
 * 22.5 degrees.
 */
export const ROUND_DIRECTIONS: readonly IAutoMovieVector3[] = Array.from(
  { length: 16 },
  (_: unknown, k: number): IAutoMovieVector3 => ({
    x: Math.cos((k * Math.PI) / 8),
    y: 0,
    z: Math.sin((k * Math.PI) / 8),
  }),
);
