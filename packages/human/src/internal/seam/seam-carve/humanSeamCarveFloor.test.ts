import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { humanSeamCarveFloor } from "./humanSeamCarveFloor";

describe("humanSeamCarveFloor", () => {
  test("is the plain minimum once the two levels part by the width or more", () => {
    assert.equal(humanSeamCarveFloor(5, 1, 4), 1);
    assert.equal(humanSeamCarveFloor(1, 9, 4), 1);
  });

  test("rounds the crease by w k^3 / 6 below the minimum, w / 6 where the levels meet", () => {
    assert.ok(Math.abs(humanSeamCarveFloor(3, 3, 6) - 2) < 1e-15);
    // |d| = 2 of w = 4: k = 1/2, so the floor sits 4 / 48 below the minimum.
    assert.ok(Math.abs(humanSeamCarveFloor(3, 5, 4) - (3 - 1 / 12)) < 1e-15);
    for (const [a, b] of [
      [0, 1.5],
      [2, -1],
      [7, 7.25],
    ] as const)
      assert.equal(humanSeamCarveFloor(a, b, 2), humanSeamCarveFloor(b, a, 2));
    for (let d: number = -3; d <= 3; d += 0.25) assert.ok(humanSeamCarveFloor(0, d, 2) <= Math.min(0, d));
  });
});
