import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { arcQuadrupedBarrel } from "./arcQuadrupedBarrel";
import { ofQuadrupedBarrel } from "./ofQuadrupedBarrel";

describe("ofQuadrupedBarrel", (): void => {
  test("is a circle of the girth over 2π at ratio one", (): void => {
    const section = ofQuadrupedBarrel(1.8, 1);
    assert.equal(section.halfWidth, section.halfDepth);
    assert.ok(Math.abs(section.halfDepth - 1.8 / (2 * Math.PI)) < 1e-15);
  });

  test("keeps the ratio and returns an oval whose perimeter is the girth", (): void => {
    for (const ratio of [0.5, 0.85, 1.25, 2]) {
      const section = ofQuadrupedBarrel(1.8, ratio);
      assert.ok(Math.abs(section.halfWidth / section.halfDepth - ratio) < 1e-15);
      // Quadrature of the arc, independent of Ramanujan's form.
      assert.ok(Math.abs(4 * arcQuadrupedBarrel(section, Math.PI / 2) - 1.8) < 1e-9, `${ratio}`);
    }
  });
});
