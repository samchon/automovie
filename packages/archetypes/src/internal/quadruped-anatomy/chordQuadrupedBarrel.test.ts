import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { chordQuadrupedBarrel } from "./chordQuadrupedBarrel";

describe("chordQuadrupedBarrel", (): void => {
  test("follows the ellipse y = b √(1 - (x / a)²) at either side of the median plane", (): void => {
    const section = { halfWidth: 5, halfDepth: 3 };
    assert.equal(chordQuadrupedBarrel(section, 0), 3);
    for (const lateral of [3, -3])
      assert.ok(Math.abs(chordQuadrupedBarrel(section, lateral) - 2.4) < 1e-15);
    for (const lateral of [4, -4])
      assert.ok(Math.abs(chordQuadrupedBarrel(section, lateral) - 1.8) < 1e-15);
  });

  test("is zero at and beyond either flank", (): void => {
    const section = { halfWidth: 5, halfDepth: 3 };
    for (const lateral of [5, -5, 5.5, -50])
      assert.equal(chordQuadrupedBarrel(section, lateral), 0);
  });
});
