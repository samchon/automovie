import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { firstDirection } from "./firstDirection";

describe("firstDirection", () => {
  test("skips vertical and still steps to the first horizontal one", () => {
    const d = firstDirection([{ x: 0, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }, { x: 0, y: 1, z: 0 }, { x: 2, y: 3, z: -1 }]);
    assert.deepEqual(d, { x: 2, y: 2, z: -1 });
  });
  test("faces +Z for a path that never moves horizontally", () => {
    assert.deepEqual(firstDirection([{ x: 1, y: 0, z: 1 }, { x: 1, y: 4, z: 1 }]), { x: 0, y: 0, z: 1 });
    assert.deepEqual(firstDirection([]), { x: 0, y: 0, z: 1 });
  });
});
