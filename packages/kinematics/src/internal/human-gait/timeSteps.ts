import type { IGaitFootprint } from "./IGaitFootprint";
import type { IGaitStep } from "./IGaitStep";

/**
 * Put footprints on a clock, each landing one period after the one before.
 *
 * The first step leaves a stance of both feet, and a foot that steps twice in
 * a row bears between, so neither flies whatever the gait's swing is.
 *
 * @param prints The footprints in order.
 * @param periods The seconds each step takes from the landing before it.
 * @param swing One foot's swing in step periods, in (0, 2).
 * @param first The second the first foot leaves.
 */
export function timeSteps(
  prints: readonly IGaitFootprint[], periods: readonly number[], swing: number, first: number,
): IGaitStep[] {
  let land: number = first;
  return prints.map(({ side, place }: IGaitFootprint, k: number): IGaitStep => {
    const alone: number = k === 0
      ? 1
      : prints[k - 1]!.side === side
        ? WALKING
        : swing;
    const swung: number = Math.min(swing, alone) * periods[k]!;
    land += k === 0 ? swung : periods[k]!;
    return { side, place, leave: k === 0 ? first : land - swung, land };
  });
}

// A walk's swing in step periods: 60 percent stance and 40 percent swing.
const WALKING: number = 0.8;
