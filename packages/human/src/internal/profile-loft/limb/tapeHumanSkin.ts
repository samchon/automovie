import { tapeHumanPoints } from "./tapeHumanPoints";

/**
 * Length of a tape pulled tight round the section of one tube, in the unit of
 * the section.
 *
 * @param radius From the middle of the section to the skin in a direction in degrees.
 */
export function tapeHumanSkin(radius: (direction: number) => number): number {
  return tapeHumanPoints(
    Array.from({ length: READINGS }, (_, i): [number, number] => {
      const direction: number = i * 360 / READINGS;
      const length: number = radius(direction);
      return [
        length * Math.cos(direction * Math.PI / 180),
        length * Math.sin(direction * Math.PI / 180),
      ];
    }),
  );
}

/** Directions at which a tape is read. A chord of 1° misses less than 0.02 mm on a girth of a metre. */
const READINGS: number = 360;
