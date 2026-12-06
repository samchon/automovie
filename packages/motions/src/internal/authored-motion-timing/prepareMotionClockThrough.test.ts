import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { motionClock } from "../phase-clock/motionClock";
import { prepareMotionClockThrough } from "./prepareMotionClockThrough";

/** Minimum-jerk share 10u³ − 15u⁴ + 6u⁵ (Flash and Hogan 1985). */
function share(u: number): number {
  return u * u * u * (10 - 15 * u + 6 * u * u);
}

test("passes the point at 1 and overshoots to the movement's whole share after it", () => {
  // Start 0, pass 1, end 2: the point lies at half the movement, whose share
  // there is 1/2, so the progress is the share doubled.
  const clock = motionClock(2, [{ name: "pass", time: 1 }]);
  const through = prepareMotionClockThrough(clock, ["start", "pass", "end"]);
  assert.equal(through(-1), 0);
  assert.equal(through(0), 0);
  assert.equal(through(0.5), share(0.25) / share(0.5));
  assert.equal(through(1), 1);
  assert.equal(through(1.5), share(0.75) / share(0.5));
  assert.equal(through(2), 2);
});

test("arrests a movement that ends on the point at its peak speed and holds 1", () => {
  // The first half of a minimum-jerk movement: half its share by the point.
  const clock = motionClock(2, [{ name: "hit", time: 1 }]);
  const through = prepareMotionClockThrough(clock, ["start", "hit", "hit"]);
  assert.equal(through(0.5), share(0.25) / share(0.5));
  assert.equal(through(1), 1);
  assert.equal(through(2), 1);
});

test("steps at the point when the movement starts there", () => {
  const clock = motionClock(2, [{ name: "hit", time: 1 }]);
  const through = prepareMotionClockThrough(clock, ["hit", "hit", "end"]);
  assert.equal(through(0.999), 0);
  assert.equal(through(1), 1);
  assert.equal(through(2), 1);
});
