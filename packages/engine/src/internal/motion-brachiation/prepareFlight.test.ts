import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { STANDARD_GRAVITY } from "../physical-gravity/STANDARD_GRAVITY";
import { prepareFlight } from "./prepareFlight";

describe("prepareFlight", () => {
  const g: number = STANDARD_GRAVITY;

  test("lasts until the arc returns to its launch height", () => {
    const flight = prepareFlight(0.5, 0.8, 2, 3);
    assert.ok(nclose(flight.end, 6 / g, 1e-15));
    const landing = flight.at(flight.end);
    assert.ok(nclose(landing.x, 0.5 + 2 * flight.end, 1e-12));
    assert.ok(nclose(landing.y, -0.8, 1e-12));
    assert.ok(nclose(landing.vy, -3, 1e-12));
  });

  test("follows the uniform-gravity parabola", () => {
    const flight = prepareFlight(0.5, 0.8, 2, 3);
    const t: number = 0.2;
    const s = flight.at(t);
    assert.ok(nclose(s.x, 0.5 + 2 * t, 1e-12));
    assert.ok(nclose(s.y, -0.8 + 3 * t - (g * t * t) / 2, 1e-12));
    assert.ok(nclose(s.vx, 2, 1e-12));
    assert.ok(nclose(s.vy, 3 - g * t, 1e-12));
    assert.equal(s.ax, 0);
    assert.equal(s.ay, -g);
  });
});
