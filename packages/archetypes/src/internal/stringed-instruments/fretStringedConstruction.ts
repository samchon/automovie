/**
 * A fret's distance from the nut along the string.
 *
 * @param scale The string's sounding length from the nut to the saddle,
 *   metres.
 * @param fret The fret's number, 0 for the nut.
 * @returns The distance, metres.
 */
export function fretStringedConstruction(scale: number, fret: number): number {
  return scale * (1 - Math.pow(2, -fret / 12));
}
