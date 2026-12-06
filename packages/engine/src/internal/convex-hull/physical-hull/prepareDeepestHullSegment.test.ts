import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareDeepestHullSegment } from "./prepareDeepestHullSegment";

describe("prepareDeepestHullSegment", () => {
  // The unit cube's six outward faces.
  const deepest = prepareDeepestHullSegment([
    { normal: { x: 1, y: 0, z: 0 }, offset: 1 },
    { normal: { x: -1, y: 0, z: 0 }, offset: 0 },
    { normal: { x: 0, y: 1, z: 0 }, offset: 1 },
    { normal: { x: 0, y: -1, z: 0 }, offset: 0 },
    { normal: { x: 0, y: 0, z: 1 }, offset: 1 },
    { normal: { x: 0, y: 0, z: -1 }, offset: 0 },
  ]);

  test("finds where a crossing segment lies deepest", () => {
    // From x = -1 to x = 3 through the centre: deepest at x = 1/2, t = 3/8.
    assert.equal(
      deepest({ x: -1, y: 0.5, z: 0.5 }, { x: 3, y: 0.5, z: 0.5 }),
      0.375,
    );
  });

  test("returns the start of a segment that only rises out of the hull", () => {
    // From the centre outward the greatest plane distance only grows.
    assert.equal(deepest({ x: 0.5, y: 0.5, z: 0.5 }, { x: 0.5, y: 0.5, z: 4 }), 0);
  });

  test("returns the end of a segment that only sinks", () => {
    assert.equal(deepest({ x: 0.5, y: 0.5, z: 4 }, { x: 0.5, y: 0.5, z: 0.5 }), 1);
  });

  test("returns null for a segment that never enters", () => {
    // y = 2 stays a whole unit outside the face y = 1.
    assert.equal(deepest({ x: -1, y: 2, z: 0.5 }, { x: 3, y: 2, z: 0.5 }), null);
  });
});
