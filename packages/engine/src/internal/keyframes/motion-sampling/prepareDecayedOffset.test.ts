import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareDecayedOffset } from "./prepareDecayedOffset";

describe("prepareDecayedOffset", () => {
  test("turns the decayed rotation vector back into a quaternion", () => {
    // A π/2 offset about +Y at rest decays as s^4 (5x/T^4 - 4x s/T^5); at the
    // cut it is the whole quarter turn.
    const offset = prepareDecayedOffset({ x: 0, y: Math.PI / 2, z: 0 }, { x: 0, y: 0, z: 0 }, 1, true);
    const start = offset(0)!;
    assert.ok(Math.abs(start.y - Math.SQRT1_2) <= 1e-12 && Math.abs(start.w - Math.SQRT1_2) <= 1e-12);
    // Halfway: s = 1/2, so (1/16)(5 - 2) = 3/16 of the angle.
    const half = offset(0.5)!;
    assert.ok(Math.abs(half.y - Math.sin((3 / 16) * (Math.PI / 4))) <= 1e-12);
  });

  test("reads no offset once the decay is done", () => {
    const offset = prepareDecayedOffset({ x: 1, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }, 1, true);
    assert.equal(offset(1), null);
  });
});
