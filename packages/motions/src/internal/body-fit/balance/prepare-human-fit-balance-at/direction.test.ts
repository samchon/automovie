import { assert, describe, test } from "../../../../../../../tooling/test-runner/src/support/unit";
import { direction } from "./direction";

describe("direction", () => {
  test("gives the unit floor direction from one point to another, ignoring height", () => {
    assert.deepEqual(direction({ x: 1, y: 5, z: 1 }, { x: 4, y: -2, z: 5 }), { x: 0.6, z: 0.8 });
  });

  test("reverses with its points", () => {
    assert.deepEqual(direction({ x: 4, y: 0, z: 5 }, { x: 1, y: 0, z: 1 }), { x: -0.6, z: -0.8 });
  });
});
