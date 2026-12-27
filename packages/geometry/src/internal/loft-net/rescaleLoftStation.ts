import type { ILoftSolid } from "../loft-solid/ILoftSolid";

/**
 * Take a station from the sketch numbers of a loft to the scale of its places, or back.
 *
 * Beyond the first and the last sketch both scales go on at the same rate, since the
 * tips lie there. A loft without places counts its sketches.
 */
export function rescaleLoftStation(
  { places }: Pick<ILoftSolid, "places">,
  station: number,
  back: boolean,
): number {
  if (!places) return station;
  const last: number = places.length - 1;
  const of = (row: number, scale: boolean): number => (scale
    ? places[row]!
    : row);
  if (station <= of(0, back)) return station - of(0, back) + of(0, !back);
  if (station >= of(last, back))
    return station - of(last, back) +
    of(last, !back);
  let low: number = 0;
  let high: number = last;
  while (high - low > 1) {
    const middle: number = (low + high) >> 1;
    if (of(middle, back) <= station) low = middle;
    else high = middle;
  }
  const share: number = (station -
    of(low, back)) /
    (of(high, back) -
    of(low, back));
  return of(low, !back) + share * (of(high, !back) - of(low, !back));
}
