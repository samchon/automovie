import type { IConeRange } from "./IConeRange";
import type { ISwivelReadingCone } from "./ISwivelReadingCone";
import { prepareConeRange } from "./prepareConeRange";

export function prepareSwivelConeExceeded(
  cone: ISwivelReadingCone,
  alternate: boolean,
  margin: number,
): (low: number, high: number) => boolean {
  const rangeOf: (low: number, high: number) => IConeRange | null =
    prepareConeRange(cone);
  const sign: number = alternate ? -1 : 1;
  const limit: number = 2 * Math.acos(Math.min(1, Math.sqrt(cone.held) / 2));
  return (low: number, high: number): boolean => {
    const range: IConeRange | null = rangeOf(low, high);
    if (range === null) return false;
    const { rhoLow, rhoHigh, xLow, xHigh }: IConeRange = range;
    // The greatest of `1 + sign · cos` for the outer cosine `x / ρ` and for
    // the middle cosine `ρ`, each at the end of its range the sign favours.
    const outer: number = Math.max(
      1 + (sign * xLow) / rhoLow,
      1 + (sign * xLow) / rhoHigh,
      1 + (sign * xHigh) / rhoLow,
      1 + (sign * xHigh) / rhoHigh,
    );
    const middle: number = 1 + sign * (alternate ? rhoLow : rhoHigh);
    const most: number = Math.max(0, outer) * Math.max(0, middle);
    if (most >= cone.held) return false;
    const least: number = 2 * Math.acos(Math.min(1, Math.sqrt(most) / 2));
    return least - limit > margin;
  };
}
