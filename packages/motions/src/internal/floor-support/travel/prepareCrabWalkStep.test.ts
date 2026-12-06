import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareCrabWalkStep } from "./prepareCrabWalkStep";

describe("prepareCrabWalkStep", () => {
  // The swing lifts on a half sine to 0.06 m at its middle.
  const LIFT: number = 0.06;

  test("stands still before its phase and after its last cycle", () => {
    const step = prepareCrabWalkStep({ cycles: 3 }, 0.5);
    assert.deepEqual(step(0), [0, 0]);
    assert.deepEqual(step(0.5), [0, 0]);
    assert.deepEqual(step(3.5), [3, 0]);
    assert.deepEqual(step(10), [3, 0]);
  });

  test("swings over the first half of each cycle and stands over the second", () => {
    const step = prepareCrabWalkStep({ cycles: 2 }, 0);
    // Half way through the swing: half a stride on, at the full lift.
    const [along, lift] = step(0.25);
    assert.ok(Math.abs(along - 0.5) < 1e-12);
    assert.ok(Math.abs(lift - LIFT) < 1e-12);
    // Standing on the second half, one stride on, on the floor.
    assert.deepEqual(step(0.5), [1, 0]);
    assert.deepEqual(step(0.9), [1, 0]);
    // The next swing starts from that stride.
    const [next] = step(1.25);
    assert.ok(Math.abs(next - 1.5) < 1e-12);
  });

  test("leaves and lands at rest on a minimum-jerk path", () => {
    const step = prepareCrabWalkStep({ cycles: 1 }, 0);
    // Flash and Hogan (1985): s(u) = 10u^3 - 15u^4 + 6u^5 with u = 2 x progress.
    const share = (u: number): number => u * u * u * (10 - 15 * u + 6 * u * u);
    for (const progress of [0.05, 0.125, 0.4]) {
      const [along, lift] = step(progress);
      const eased: number = share(progress / 0.5);
      assert.ok(Math.abs(along - eased) < 1e-12);
      assert.ok(Math.abs(lift - Math.sin(Math.PI * eased) * LIFT) < 1e-12);
    }
  });
});
