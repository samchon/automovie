import { AutoMovieGeometryMath } from "@automovie/geometry";

import { tapeHumanPoints } from "./tapeHumanPoints";

/**
 * Length of a tape pulled tight round the section of one tube, in the unit of
 * the section.
 *
 * @param radius From the middle of the section to the skin in a direction in degrees,
 *   or 360 pre-sampled radii at `0..359` degrees.
 */
export function tapeHumanSkin(radius: ((direction: number) => number) | ArrayLike<number>): number {
  return tapeHumanPoints(
    Array.from({ length: READINGS }, (_, i): [number, number] => {
      const direction: number = i * 360 / READINGS;
      const length: number = typeof radius === "function" ? radius(direction) : radius[i]!;
      const angle: number = direction * Math.PI / 180;
      return [
        length * AutoMovieGeometryMath.cos(angle),
        length * AutoMovieGeometryMath.sin(angle),
      ];
    }),
  );
}

/** Directions at which a tape is read. A chord of 1° misses less than 0.02 mm on a girth of a metre. */
const READINGS: number = 360;
