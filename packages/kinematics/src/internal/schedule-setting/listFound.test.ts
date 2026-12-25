import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IAskedDuration } from "./IAskedDuration";
import { isSameSeconds } from "./isSameSeconds";
import { listFound } from "./listFound";
import { markFound } from "./markFound";

/** A least time from the begin to a moment. */
const ask = (to: number, least: number): IAskedDuration => ({
  statement: -1,
  bound: { from: 0, to, least, most: Infinity, prefers: null, statement: null, limit: null },
});

describe("The order in which bounds were found", (): void => {
  test("a later round stands behind an earlier one, and a bound that is asked again keeps its place", (): void => {
    const none = { durations: [], limits: new Map<string, readonly IAskedDuration[]>() };
    const first = { ...none, limits: new Map([["0/0", markFound(none, [ask(2, 1), ask(3, 1)])]]) };
    const second = { ...first, durations: markFound(first, [ask(4, 1)]) };
    const stored: readonly IAskedDuration[] = second.limits.get("0/0")!;
    const third = { ...second, limits: new Map([["0/0", markFound(second, [ask(2, 5), ask(5, 1)], stored)]]) };
    assert.deepEqual(listFound(second).map(({ bound, found }) => [bound.to, found]), [[2, 1], [3, 1], [4, 2]]);
    assert.deepEqual(listFound(third).map(({ bound, found }) => [bound.to, bound.least, found]), [[2, 5, 1], [4, 1, 2], [5, 1, 3]]);
  });

  test("seconds are the same within the tolerance, also those that never come", (): void => {
    const times = Float64Array.of(0, 4, Number.NaN);
    assert.equal(isSameSeconds(times, Float64Array.of(0, 4.0005, Number.NaN), 0.001), true);
    assert.equal(isSameSeconds(times, Float64Array.of(0, 4.002, Number.NaN), 0.001), false);
    assert.equal(isSameSeconds(times, Float64Array.of(0, 4, 5), 0.001), false);
  });
});
