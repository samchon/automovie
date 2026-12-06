import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { minimumSiegeClearance } from "./minimumSiegeClearance";

/** Asserts `low` bounds `exact` from below within a few binary64 places. */
function bounds(low: number, exact: number): void {
  assert.ok(low <= exact && exact - low <= 1e-12, `${low} does not bound ${exact} closely from below`);
}

test("takes the lower end of a domain without the stationary angle", (): void => {
  // h + c·cos θ over [0, 90] with (h, c) = (1, 0.5): 1.5 at 0, 1 at 90.
  bounds(minimumSiegeClearance(1, 0.5, 0, 0, 90), 1);
  bounds(minimumSiegeClearance(1, 0.5, 0, 0, 0), 1.5);
});

test("drops to h - |(c, s)| when the domain holds the stationary angle", (): void => {
  bounds(minimumSiegeClearance(1, 0.5, 0, 0, 360), 0.5);
  // (c, s) = (0.3, 0.4) has amplitude 0.5, least at atan2(0.4, 0.3) + 180 degrees.
  const least: number = (Math.atan2(0.4, 0.3) * 180) / Math.PI + 180;
  bounds(minimumSiegeClearance(2, 0.3, 0.4, least - 1, least + 1), 1.5);
  bounds(minimumSiegeClearance(2, 0.3, 0.4, least + 360 - 1, least + 360 + 1), 1.5);
});

test("bounds every sampled height of the domain from below", (): void => {
  const low: number = minimumSiegeClearance(2, -0.7, 0.2, 30, 250);
  for (let angle: number = 30; angle <= 250; angle += 0.5) {
    const radians: number = (angle * Math.PI) / 180;
    assert.ok(2 - 0.7 * Math.cos(radians) + 0.2 * Math.sin(radians) >= low);
  }
});

test("refuses a reversed domain", (): void => {
  assert.throws(() => minimumSiegeClearance(1, 0.5, 0, 90, 0), RangeError);
});
