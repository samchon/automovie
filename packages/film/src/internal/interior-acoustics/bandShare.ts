/**
 * Prepare the share of one band in a sound, in decibels at any frequency.
 *
 * It falls from its centre to the next one on each side as a quarter of a cosine
 * over the logarithm of the frequency, so the energies of all bands add up to
 * the sound's. The first band keeps all that lies below it, and the last all
 * that lies above.
 *
 * @param centres Centre frequencies in hertz, rising.
 * @param index The band.
 */
export function bandShare(
  centres: readonly number[],
  index: number,
): (
  hz: number,
) => number {
  const places: number[] = centres.map((hz): number => Math.log2(hz));
  const own: number = places[index]!;
  return (hz: number): number => {
    const place: number = Math.log2(hz);
    const next: number | undefined = places[place < own
      ? index - 1
      : index + 1];
    if (next === undefined) return 0;
    const away: number = Math.min(1, (place - own) / (next - own));
    return Math.max(FLOOR, 20 * Math.log10(Math.cos((away * Math.PI) / 2)));
  };
}

/** Level in decibels where a band has no share left. */
const FLOOR: number = -80;
