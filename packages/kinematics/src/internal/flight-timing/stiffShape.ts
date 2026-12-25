import type { AutoMoviePhysicsFlight } from "@automovie/physics";

/**
 * The mass of a flight that is asked for its centre alone: one shape that keeps itself, with its centre at
 * the origin.
 *
 * @param inertia Its inertia, or `null` where only weight acts, which turns nothing.
 */
export function stiffShape(
  second: number,
  inertia: Float64Array | null,
): AutoMoviePhysicsFlight.IShape {
  return {
    second,
    centre: { x: 0, y: 0, z: 0 },
    inertia: inertia ?? new Float64Array(6),
    inner: { x: 0, y: 0, z: 0 },
  };
}
