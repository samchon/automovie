/**
 * A fret's distance from the nut along the string.
 * Parameter scale: The string's sounding length from the nut to the saddle,
 * metres.
 * Parameter fret: The fret's number, 0 for the nut.
 * Returns: The distance, metres.
 */
export function fretStringedConstruction(scale: number, fretStringedConstruction: number): number {
  return scale * (1 - Math.pow(2, -fretStringedConstruction / 12));
}
