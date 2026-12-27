import { HUMAN_TAPE_DIRECTIONS } from "./HUMAN_TAPE_DIRECTIONS";
import { tapeHumanPoints } from "./tapeHumanPoints";

/**
 * Length of a tape pulled tight round the section of one tube, in the unit of
 * the section.
 *
 * @param radius From the middle of the section to the skin in a direction in degrees,
 *   or 360 pre-sampled radii at `0..359` degrees.
 */
export function tapeHumanSkin(
  radius: ((direction: number) => number) | ArrayLike<number>,
): number {
  const points: [number, number][] = [];
  for (let i: number = 0; i < HUMAN_TAPE_DIRECTIONS.length; ++i) {
    const { cos, sin } = HUMAN_TAPE_DIRECTIONS[i]!;
    const length: number = typeof radius === "function"
      ? radius(i)
      : radius[i]!;
    points.push([length * cos, length * sin]);
  }
  return tapeHumanPoints(points);
}
