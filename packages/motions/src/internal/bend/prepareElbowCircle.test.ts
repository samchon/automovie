import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareElbowCircle } from "./prepareElbowCircle";

describe("prepareElbowCircle", () => {
  const circle = prepareElbowCircle(0.3, 0.4);
  const shoulder = { x: 0, y: 0, z: 0 };

  test("lifts the elbow toward the given side by the law of cosines", () => {
    // A 3-4-5 triangle: the elbow lies 0.18 m along a 0.5 m span and 0.24 m off it.
    assert.ok(vclose(circle(shoulder, { x: 0.5, y: 0, z: 0 }, { x: 0.1, y: 1, z: 0 })!, { x: 0.18, y: 0.24, z: 0 }, 1e-12));
    assert.ok(vclose(circle(shoulder, { x: 0.5, y: 0, z: 0 }, { x: 0, y: 0, z: -2 })!, { x: 0.18, y: 0, z: -0.24 }, 1e-12));
  });

  test("has no circle at or beyond full reach, at or inside the links' slack, or on a zero span", () => {
    assert.equal(circle(shoulder, { x: 0.7, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }), undefined);
    assert.equal(circle(shoulder, { x: 0.1, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }), undefined);
    assert.equal(circle(shoulder, shoulder, { x: 0, y: 1, z: 0 }), undefined);
  });

  test("has no nearest point toward a direction along the span", () => {
    assert.equal(circle(shoulder, { x: 0.5, y: 0, z: 0 }, { x: 3, y: 0, z: 0 }), undefined);
  });
});
