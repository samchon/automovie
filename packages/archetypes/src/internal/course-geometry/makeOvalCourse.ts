import type { AutoMovieArchetypeOval } from "../../core/AutoMovieArchetypeOval";

/**
 * Derive the equal straights of an origin-centred oval from its lap length and turn radius.
 */
export function makeOvalCourse(
  lap: number,
  radius: number,
): AutoMovieArchetypeOval.IOval {
  return {
    centre: { x: 0, y: 0, z: 0 },
    heading: 0,
    straight: (lap - 2 * Math.PI * radius) / 2,
    radius,
  };
}
