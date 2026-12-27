import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { meetHumanRing } from "./meetHumanRing";

/**
 * Follow successive rays round a fold. Strict clockwise turns about the
 * centre and one upward crossing of its left ray imply exactly one winding.
 * Other outlines and angles outside one revolution use the farthest positive crossing.
 */
export function prepareHumanRing(
  ring: readonly Point[],
  centre: AutoMovieVector3Tuple,
): (
  turn: number,
) => AutoMovieVector3Tuple {
  const full = (turn: number): AutoMovieVector3Tuple => meetHumanRing(
    ring,
    centre,
    turn,
  );
  const [left, height, ahead] = centre;
  let start: number = -1;
  for (let i: number = 0; i < ring.length; ++i) {
    const [x, z] = ring[i]!;
    const [u, v] = ring[(i + 1) % ring.length]!;
    const a: number = (x - left) * (v - ahead);
    const b: number = (z - ahead) * (u - left);
    // Each product includes two subtractions and a multiplication. Only
    // certify a turn when the difference clears rounding in both products.
    if (!(b - a >
      4 * Number.EPSILON * (Math.abs(a) +
      Math.abs(b))))
      return full;
    if (z < ahead && v >= ahead) {
      if (start >= 0) return full;
      start = i;
    }
  }
  if (start < 0) return full;
  let edge: number = start;
  let previous: number = 0;
  return (turn) => {
    if (turn < 0 || turn >= 360) return full(turn);
    // A second sweep (e.g. the 42-point tape after the integer outline)
    // starts at the same crossing. It need not rescan every chord per ray.
    if (turn < previous) edge = start;
    previous = turn;
    const angle: number = turn * Math.PI / 180;
    const dx: number = -AutoMovieGeometryMath.cos(angle);
    const dz: number = AutoMovieGeometryMath.sin(angle);
    // With clockwise chords only the near-to-far sign order below
    // intersects the positive ray. Include an exact vertex once.
    for (; edge <= start + ring.length; ++edge) {
      const [x, z] = ring[edge % ring.length]!;
      const [u, v] = ring[(edge + 1) % ring.length]!;
      const a: number = (x - left) * dz - (z - ahead) * dx;
      const b: number = (u - left) * dz - (v - ahead) * dx;
      if (a < 0 && b >= 0) {
        const t: number = a / (a - b);
        const far: number = Math.max(
          0,
          (x + t * (u - x) - left) * dx + (z + t * (v - z) - ahead) * dz,
        );
        return [left + far * dx, height, ahead + far * dz];
      }
    }
    return full(turn);
  };
}

type Point = readonly [number, number];
