import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { humanBendArcHalf } from "./humanBendArcHalf";

const TOLERANCE: number = 1e-12;

describe("humanBendArcHalf", () => {
  test("gives 15 r theta / 16 for the turn angle theta between the two segments", () => {
    // Right angle.
    near(humanBendArcHalf([0, 0, 0], [10, 0, 0], [10, 20, 0], 8), (15 * 8 * Math.PI) / 32);
    // 60 degrees, out of the xy plane, with unequal segments.
    near(
      humanBendArcHalf([0, 0, -3], [0, 0, 0], [0, 5 * Math.sin(Math.PI / 3), 5 * Math.cos(Math.PI / 3)], 4),
      (15 * 4 * (Math.PI / 3)) / 16,
    );
  });

  test("is zero for a straight joint and largest for a full turn back", () => {
    assert.equal(humanBendArcHalf([0, 0, 0], [1, 1, 1], [2, 2, 2], 5), 0);
    near(humanBendArcHalf([0, 0, 0], [4, 0, 0], [1, 0, 0], 2), (15 * 2 * Math.PI) / 16);
  });

  test("depends on the angle only, not the segment lengths or position", () => {
    const a: number = humanBendArcHalf([0, 0, 0], [3, 0, 0], [3, 3, 0], 6);
    const b: number = humanBendArcHalf([100, 50, 7], [100, 50, 107], [100, 250, 107], 6);
    near(a, b);
  });

  test("refuses a zero-length segment or a radius that is not positive", () => {
    assert.throws(() => humanBendArcHalf([1, 1, 1], [1, 1, 1], [2, 2, 2], 3), /positive segments and radius/);
    assert.throws(() => humanBendArcHalf([0, 0, 0], [1, 0, 0], [1, 0, 0], 3), /positive segments and radius/);
    assert.throws(() => humanBendArcHalf([0, 0, 0], [1, 0, 0], [1, 1, 0], 0), /positive segments and radius/);
  });
});

function near(actual: number, expected: number): void {
  assert.ok(Math.abs(actual - expected) <= TOLERANCE, `${actual} vs ${expected}`);
}
