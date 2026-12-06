import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { scanPassageSearch } from "./scanPassageSearch";

// Bisection contracts a two-second bracket by 2^-40.
const EDGE_SECONDS: number = 2 * 2 ** -40 + 40 * Number.EPSILON;
// Golden-section search contracts it by phi^40.
const MINIMUM_SECONDS: number = 2 * ((Math.sqrt(5) - 1) / 2) ** 40 + 40 * Number.EPSILON;
// A quadratic residual at the minimum squares the time error, plus rounding.
const MINIMUM_METRES: number = MINIMUM_SECONDS ** 2 + Number.EPSILON;

/**
 * Scan a clearance of (t - centre)^2 sampled at the given times.
 */
function scan(times: number[], centre: number, required: number): ReturnType<typeof scanPassageSearch> {
  const clearance = (seconds: number): number => (seconds - centre) ** 2;
  return scanPassageSearch(
    { subject: "moving", other: "fixed", required, at: clearance, sampled: (at: number): number => clearance(times[at]!) },
    times,
  );
}

test("finds a dip between samples that all clear the margin, and refines its minimum", (): void => {
  // (t - 1/2)^2 under 1/16 between 1/4 and 3/4, while 0, 1 and 2 all clear it.
  const [dip, ...rest] = scan([0, 1, 2], 1 / 2, 1 / 16);
  assert.equal(rest.length, 0);
  assert.ok(nclose(dip!.from, 1 / 4, EDGE_SECONDS) && nclose(dip!.to, 3 / 4, EDGE_SECONDS), JSON.stringify(dip));
  assert.ok(nclose(dip!.seconds, 1 / 2, MINIMUM_SECONDS) && nclose(dip!.clearance, 0, MINIMUM_METRES));
});

test("groups consecutive violating samples into one conflict with its pair and slack", (): void => {
  // (t - 1)^2 under 9/16 between 1/4 and 7/4, over three violating samples.
  const [conflict, ...rest] = scan([0, 1 / 2, 1, 3 / 2, 2], 1, 9 / 16);
  assert.equal(rest.length, 0);
  assert.ok(nclose(conflict!.from, 1 / 4, EDGE_SECONDS) && nclose(conflict!.to, 7 / 4, EDGE_SECONDS), JSON.stringify(conflict));
  assert.deepEqual([conflict!.subject, conflict!.other, conflict!.required], ["moving", "fixed", 9 / 16]);
});

test("admits an exact tangency at a zero margin", (): void => {
  assert.deepEqual(scan([0, 1, 2], 1, 0), []);
});
