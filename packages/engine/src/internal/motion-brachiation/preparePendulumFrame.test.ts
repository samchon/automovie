import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { preparePendulumFrame } from "./preparePendulumFrame";

describe("preparePendulumFrame", () => {
  const frame = preparePendulumFrame(2, 4.9);

  test("hangs below the pivot with only centripetal acceleration at the bottom", () => {
    const s = frame(0, 1.5);
    assert.ok(s.x === 0 && s.y === -2 && s.vx === 3 && s.vy === 0);
    assert.ok(s.ax === 0);
    assert.equal(s.ay, 4.5);
  });

  test("accelerates along the tangent by the pendulum equation at rest", () => {
    const s = frame(Math.PI / 2, 0);
    assert.ok(nclose(s.x, 2, 1e-15) && nclose(s.y, 0, 1e-15));
    assert.ok(nclose(s.ax, 0, 1e-15) && nclose(s.ay, -9.8, 1e-15));
  });

  test("keeps the velocity tangent and the radial acceleration at L·rate² toward the pivot", () => {
    for (const [theta, rate] of [[0.3, 1.2], [-1.1, -0.4], [2.5, 3]] as const) {
      const s = frame(theta, rate);
      assert.ok(nclose(s.x * s.vx + s.y * s.vy, 0, 1e-12));
      assert.ok(nclose(Math.hypot(s.vx, s.vy), 2 * Math.abs(rate), 1e-12));
      assert.ok(nclose((s.ax * s.x + s.ay * s.y) / 2, -2 * rate * rate, 1e-12));
      const tangential: number = (s.ax * s.vx + s.ay * s.vy) / (2 * rate);
      assert.ok(nclose(tangential, -2 * 4.9 * Math.sin(theta), 1e-12));
    }
  });
});
