import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { release } from "./release";

describe("release", () => {
  test("stops the step where the chord first reaches the unloaded length", () => {
    // Moving straight outward at 1 m/s from a chord of 1 m to a length of 1.5 m.
    const from = { time: 0, position: { forward: 0, up: 1 }, velocity: { forward: 0, up: 1 }, acceleration: { forward: 0, up: 0 } };
    const to = { time: 1, position: { forward: 0, up: 2 }, velocity: { forward: 0, up: 1 }, acceleration: { forward: 0, up: 0 } };
    const released = release(from, to, 1.5, 1);
    assert.ok(Math.abs(released.time - 0.5) < 1e-12);
    assert.ok(Math.abs(Math.hypot(released.position.forward, released.position.up) - 1.5) < 1e-12);
  });
  test("solves the quartic of an accelerated step", () => {
    const from = { time: 0, position: { forward: 0.6, up: 0.8 }, velocity: { forward: 0, up: 0 }, acceleration: { forward: 6, up: 8 } };
    const to = { time: 1, position: { forward: 3.6, up: 4.8 }, velocity: { forward: 6, up: 8 }, acceleration: { forward: 6, up: 8 } };
    const released = release(from, to, 2, 1);
    // r(t) = 1 + 5 t^2 reaches 2 at t = 1/sqrt(5).
    assert.ok(Math.abs(released.time - 1 / Math.sqrt(5)) < 1e-12);
  });
});
