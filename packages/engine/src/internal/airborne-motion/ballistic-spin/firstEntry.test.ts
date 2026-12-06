import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { firstEntry } from "./firstEntry";
import { prepareStep } from "./prepareStep";

describe("firstEntry", (): void => {
  const floor = { point: { x: 0, y: 0, z: 0 }, normal: { x: 0, y: 1, z: 0 } };

  test("finds the exact falling root of sphere-plane clearance and ignores rising or clear arcs", (): void => {
    // Constant downward velocity -2 m/s from y = 1.5 m to y = -0.5 m over [0, 1] with radius 0.5 m:
    // clearance(t) = 1.5 - 2 t - 0.5 = 1 - 2 t -> crosses 0 falling at t = 0.5 s!
    const falling = prepareStep(
      0,
      1,
      { position: { x: 0, y: 1.5, z: 0 }, velocity: { x: 0, y: -2, z: 0 } },
      { position: { x: 0, y: -0.5, z: 0 }, velocity: { x: 0, y: -2, z: 0 } },
    );
    assert.ok(Math.abs(firstEntry(falling, floor, 0.5) - 0.5) <= 1e-12);

    // Rising through the plane (upward velocity +2 m/s) has positive normal velocity, so it is not an entry.
    const rising = prepareStep(
      0,
      1,
      { position: { x: 0, y: -0.5, z: 0 }, velocity: { x: 0, y: 2, z: 0 } },
      { position: { x: 0, y: 1.5, z: 0 }, velocity: { x: 0, y: 2, z: 0 } },
    );
    assert.equal(firstEntry(rising, floor, 0.5), Infinity);

    // Staying strictly above the plane returns Infinity via Bernstein convex-hull pruning.
    const clear = prepareStep(
      0,
      1,
      { position: { x: 0, y: 3, z: 0 }, velocity: { x: 0, y: -1, z: 0 } },
      { position: { x: 0, y: 2, z: 0 }, velocity: { x: 0, y: -1, z: 0 } },
    );
    assert.equal(firstEntry(clear, floor, 0.5), Infinity);
  });
});
