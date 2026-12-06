import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IPassageSearchPair } from "./IPassageSearchPair";
import { leastPassageSearch } from "./leastPassageSearch";

/** A pair whose clearance is the parabola 0.1 + (t - 0.37)², counting its readings. */
function parabola(): IPassageSearchPair & { readings: number } {
  const pair = {
    subject: "cart",
    other: "pillar",
    required: 0.05,
    readings: 0,
    at(seconds: number): number {
      pair.readings += 1;
      return 0.1 + (seconds - 0.37) ** 2;
    },
    sampled: (): number => Number.NaN,
  };
  return pair;
}

test("finds a convex clearance's minimum, reusing one reading per golden-section step", (): void => {
  const pair = parabola();
  const least = leastPassageSearch(pair, 0, 1, { seconds: 0.4, clearance: 0.1009 });
  // Two opening readings, then one per step of the forty.
  assert.equal(pair.readings, 42);
  assert.ok(Math.abs(least.seconds - 0.37) <= 1e-8, `${least.seconds}`);
  assert.ok(least.clearance >= 0.1 && least.clearance - 0.1 <= 1e-16, `${least.clearance}`);
});

test("keeps the sampled minimum when no inner reading is lower", (): void => {
  const sampled = { seconds: 0.37, clearance: 0.1 };
  assert.equal(leastPassageSearch(parabola(), 0, 1, sampled), sampled);
});
