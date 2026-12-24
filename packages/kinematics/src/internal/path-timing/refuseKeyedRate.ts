import type { IAutoMovieStagingResult } from "@automovie/interface";

import { DURATION_CLOSENESS } from "./DURATION_CLOSENESS";
import { GREATEST_RATE } from "./GREATEST_RATE";
import type { IKeyedKnot } from "./IKeyedKnot";
import { refusePath } from "./refusePath";

/** What is told of the first stated rate at which one cubic beside it would run back, or `null`. */
export function refuseKeyedRate(
  knots: readonly IKeyedKnot[],
): Extract<IAutoMovieStagingResult<never>, { readonly success: false }> | null {
  const slopes: readonly number[] = knots.slice(1).map((
    { at, second }: IKeyedKnot,
    piece: number,
  ): number =>
    (at - knots[piece].at) / (second - knots[piece].second));
  for (const [index, { at, second, rate }] of knots.entries()) {
    const greatest: number = GREATEST_RATE *
      Math.min(slopes[index - 1] ?? Infinity, slopes[index] ?? Infinity);
    if (rate === null || rate <= greatest * (1 + DURATION_CLOSENESS)) continue;
    return refusePath({
      kind: "conflict",
      value: rate,
      expected: `A change of the parameter from 0 to ${Number(greatest.toPrecision(6))} per second there`,
      reason: `At ${Number(second.toPrecision(6))} s and parameter ${Number(at.toPrecision(6))} the way would run back with ${Number(rate.toPrecision(6))} per second, because the marks beside it leave it too much time. It changes its speed in a part of that time.`,
      fix: "State a lower speed there, or other seconds of the marks.",
    });
  }
  return null;
}
