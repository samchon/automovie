import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { humanSeamAngle } from "./humanSeamAngle";

describe("humanSeamAngle", () => {
  test("measures the angle between two directions, whatever their lengths", () => {
    assert.ok(Math.abs(humanSeamAngle([1, 0, 0], [0, 3, 0]) - Math.PI / 2) < 1e-15);
    assert.ok(Math.abs(humanSeamAngle([2, 0], [-5, 0]) - Math.PI) < 1e-15);
    assert.equal(humanSeamAngle([0, 4, 0], [0, 1, 0]), 0);
    assert.ok(Math.abs(humanSeamAngle([1, 0], [Math.cos(0.3), Math.sin(0.3)]) - 0.3) < 1e-15);
  });

  test("keeps relative precision for a tiny angle, where acos of the dot product loses it", () => {
    const angle: number = 1e-9;
    assert.ok(Math.abs(humanSeamAngle([1, 0], [Math.cos(angle), Math.sin(angle)]) - angle) < 1e-22);
  });
});
