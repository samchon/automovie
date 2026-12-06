import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { deadPosition } from "./deadPosition";

describe("deadPosition", () => {
  test("fades from the extrapolated position to the target", () => {
    const from = { x: 0, y: 0, z: 0 };
    const velocity = { x: 1, y: 2, z: 0 };
    const to = { x: 4, y: 0, z: 0 };
    // Extrapolated 2 s: (2, 4, 0); halfway to (4, 0, 0) is (3, 2, 0).
    assert.deepEqual(deadPosition(from, velocity, 2, to, 0.5), { x: 3, y: 2, z: 0 });
    assert.deepEqual(deadPosition(from, velocity, 2, to, 0), { x: 2, y: 4, z: 0 });
    assert.deepEqual(deadPosition(from, velocity, 2, to, 1), to);
  });
});
