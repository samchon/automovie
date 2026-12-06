import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { velocity } from "./velocity";

describe("velocity", (): void => {
  test("is the backward difference of one bone scaled by the rate", (): void => {
    const poses = [
      [{ x: 0, y: 0, z: 0 }, { x: 1, y: 2, z: 3 }],
      [{ x: 9, y: 9, z: 9 }, { x: 1.5, y: 2, z: 2 }],
    ];
    assert.deepEqual(velocity(poses, 1, 0, 1, 24), { x: 12, y: 0, z: -24 });
    assert.deepEqual(velocity(poses, 0, 0, 1, 24), { x: 0, y: 0, z: 0 });
  });
});
