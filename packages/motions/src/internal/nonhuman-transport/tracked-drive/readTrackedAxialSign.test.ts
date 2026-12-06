import type { IAutoMovieTransform } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { readTrackedAxialSign } from "./readTrackedAxialSign";

const HALF: number = Math.SQRT1_2;
const REST: IAutoMovieTransform = {
  translation: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
  scale: { x: 1, y: 1, z: 1 },
};

describe("readTrackedAxialSign", () => {
  test("reads the side of an axis along the chassis X", () => {
    assert.equal(readTrackedAxialSign(REST, { x: 1, y: 0, z: 0 }), 1);
    assert.equal(readTrackedAxialSign(REST, { x: -2, y: 0, z: 0 }), -1);
  });

  test("reads the axis through the joint's rest turn", () => {
    // A quarter turn about +Z carries the joint's +Y onto the chassis -X.
    const turned: IAutoMovieTransform = { ...REST, rotation: { x: 0, y: 0, z: HALF, w: HALF } };
    assert.equal(readTrackedAxialSign(turned, { x: 0, y: 1, z: 0 }), -1);
  });

  test("reads 0 for an axis off the X line", () => {
    assert.equal(readTrackedAxialSign(REST, { x: 1, y: 0.01, z: 0 }), 0);
    assert.equal(readTrackedAxialSign(REST, { x: 0, y: 0, z: 1 }), 0);
  });
});
