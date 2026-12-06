import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareDeadRotation } from "./prepareDeadRotation";

const IDENTITY = { x: 0, y: 0, z: 0, w: 1 } as const;

describe("prepareDeadRotation", () => {
  test("turns by the spin in radians per second, then fades to the target", () => {
    // π/2 rad/s about +Y for 1 s is a quarter turn.
    const rotate = prepareDeadRotation(IDENTITY, { x: 0, y: Math.PI / 2, z: 0 });
    const spun = rotate(1, IDENTITY, 0);
    assert.ok(Math.abs(spun.y - Math.SQRT1_2) <= 1e-12 && Math.abs(spun.w - Math.SQRT1_2) <= 1e-12);
    // Halfway back to the identity is an eighth turn.
    const faded = rotate(1, IDENTITY, 0.5);
    assert.ok(Math.abs(faded.y - Math.sin(Math.PI / 8)) <= 1e-12);
    const arrived = rotate(1, IDENTITY, 1);
    assert.ok(Math.abs(arrived.y) <= 1e-12 && Math.abs(arrived.w - 1) <= 1e-12);
  });

  test("holds the orientation without spin", () => {
    const rotate = prepareDeadRotation({ x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 }, { x: 0, y: 0, z: 0 });
    const held = rotate(5, IDENTITY, 0);
    assert.ok(Math.abs(held.y - Math.SQRT1_2) <= 1e-12 && Math.abs(held.w - Math.SQRT1_2) <= 1e-12);
  });
});
