import { HUMAN_BEND_STRAIN_RESERVE } from "./HUMAN_BEND_STRAIN_RESERVE";
import type { IPastRange } from "./IPastRange";

/**
 * Prepare how far an angle lies past a clinical range's reserved interior.
 *
 * @param range The range, degrees; none reads every angle as within.
 * @returns The excess, degrees, below the range's minimum or above its
 *   maximum, each end drawn inward by `HUMAN_BEND_STRAIN_RESERVE` of the span.
 */
export function preparePast(
  range: IPastRange | null | undefined,
): (value: number) => number {
  if (range === null || range === undefined) return (): number => 0;
  const { max }: IPastRange = range;
  const reserve: number = HUMAN_BEND_STRAIN_RESERVE * (max - range.min);
  const low: number = range.min + reserve;
  return (value: number): number =>
    Math.max(0, low - value, value - max + reserve);
}
