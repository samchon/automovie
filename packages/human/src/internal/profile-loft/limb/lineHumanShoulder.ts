import { HUMAN_SHOULDER_TURN } from "./HUMAN_SHOULDER_TURN";

/**
 * Upper line of the shoulder, which rises over the trapezius from the acromion ever steeper to the side of the neck, as a parabola.
 *
 * @param rise Share of the height between the two.
 * @param turn How far aside the line runs for its height at the side of the neck, against its mean.
 * @returns Share of the way from the acromion to the side of the neck.
 */
export function lineHumanShoulder(
  rise: number,
  turn: number = HUMAN_SHOULDER_TURN,
): number {
  return (2 - turn) * rise - (1 - turn) * rise * rise;
}
