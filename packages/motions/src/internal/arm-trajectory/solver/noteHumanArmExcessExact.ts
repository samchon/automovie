import { noteHumanArmExcess } from "./noteHumanArmExcess";

/**
 * A bucket's bound after an exact reading: its excess while the probe or corner
 * lies outside the shape, no bound otherwise.
 * Parameter noted: The bucket's bound before it, millimetres.
 * Parameter short: The exact excess, millimetres.
 * Parameter gap: The probe's or corner's distance from the shape's surface,
 * metres, negative inside.
 * Returns: The bucket's bound, millimetres.
 */
export function noteHumanArmExcessExact(
  noted: number,
  short: number,
  gap: number,
): number {
  return noteHumanArmExcess(noted, gap > 0 ? short : Infinity);
}
