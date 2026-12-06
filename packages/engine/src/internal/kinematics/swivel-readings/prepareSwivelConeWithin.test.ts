import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import type { ISwivelReadingCone } from "./ISwivelReadingCone";
import { prepareSwivelConeWithin } from "./prepareSwivelConeWithin";

// A level middle sine keeps the radius at one, so a constant outer component
// cos(phi) places the reading phi from the cone axis. A 60 degree swing holds
// 2 (1 + cos 60) = 3.
function cone(phiDeg: number, middle: number = 0): ISwivelReadingCone {
  return { middle: { a: middle, b: 0, c: 0 }, outer: { a: Math.cos((phiDeg * Math.PI) / 180), b: 0, c: 0 }, held: 3 };
}
const MARGIN: number = (6 * Math.PI) / 180;

describe("prepareSwivelConeWithin", () => {
  test("certifies a reading inside the swing cone", () => {
    assert.equal(prepareSwivelConeWithin(cone(50), false, 0)(0, 90), true);
  });

  test("refuses a reading outside the cone unless the margin covers it", () => {
    assert.equal(prepareSwivelConeWithin(cone(70), false, 0)(0, 90), false);
    assert.equal(prepareSwivelConeWithin(cone(65), false, MARGIN)(0, 90), true);
  });

  test("certifies nothing where the reading reaches a pole", () => {
    assert.equal(prepareSwivelConeWithin(cone(10, 1), false, 0)(0, 90), false);
  });
});
