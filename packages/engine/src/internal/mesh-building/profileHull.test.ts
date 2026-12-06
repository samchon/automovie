import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { profileHull } from "./profileHull";

describe("profileHull", () => {
  test("returns a convex profile's corners counter-clockwise", () => {
    const hull = profileHull([{ x: 0, y: 0 }, { x: 0, y: 1 }, { x: 1, y: 1 }, { x: 1, y: 0 }]);
    assert.equal(hull.length, 4);
    let twice: number = 0;
    for (let i: number = 0; i < hull.length; ++i) {
      const a = hull[i]!;
      const b = hull[(i + 1) % hull.length]!;
      twice += a.x * b.y - a.y * b.x;
    }
    assert.equal(twice, 2);
  });

  test("refuses a collinear profile and one with an interior point", () => {
    assert.throws(() => profileHull([{ x: 0, y: 0 }, { x: 1, y: 1 }, { x: 2, y: 2 }]), /three non-collinear/);
    assert.throws(() => profileHull([{ x: 0, y: 0 }, { x: 2, y: 0 }, { x: 1, y: 0.5 }, { x: 1, y: 2 }]), /must be convex/);
  });
});
