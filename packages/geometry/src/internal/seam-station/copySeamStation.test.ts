import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { copySeamStation } from "./copySeamStation";
import type { IAutoMovieLoftChain } from "../../geometry/loft/IAutoMovieLoftChain";

describe("copySeamStation", () => {
  const frame = { origin: [1, 2, 3], u: [4, 5, 6], v: [7, 8, 9] } satisfies NonNullable<
    IAutoMovieLoftChain.ILayer["frameSlopes"]
  >;
  const owner: IAutoMovieLoftChain.ILayer = {
    y: 5,
    coefficients: [1, 2],
    slopes: [3, -4],
    curvatures: [5, 6],
    frameSlopes: frame,
    frameCurvatures: frame,
  };

  it("flips first derivatives and keeps second ones for a reversed station", () => {
    const copied = copySeamStation(owner, -1);
    assert.deepEqual(copied.coefficients, [1, 2]);
    assert.deepEqual(copied.slopes, [-3, 4]);
    assert.deepEqual(copied.curvatures, [5, 6]);
    assert.deepEqual(copied.frameSlopes, [-1, -2, -3, -4, -5, -6, -7, -8, -9]);
    assert.deepEqual(copied.frameCurvatures, [1, 2, 3, 4, 5, 6, 7, 8, 9]);
  });

  it("scales slopes by the factor and curvatures by its square", () => {
    const copied = copySeamStation(owner, 2);
    assert.deepEqual(copied.slopes, [6, -8]);
    assert.deepEqual(copied.curvatures, [20, 24]);
    assert.deepEqual(copied.frameCurvatures, [4, 8, 12, 16, 20, 24, 28, 32, 36]);
  });

  it("takes an unframed owner's plane as the horizontal plane at its station", () => {
    // Origin (0, y, 0) with axes x and z, flattened origin, u, v.
    assert.deepEqual(copySeamStation(owner, 1).plane, [0, 5, 0, 1, 0, 0, 0, 0, 1]);
  });

  it("copies the coefficients rather than sharing them", () => {
    const copied = copySeamStation(owner, 1);
    copied.coefficients[0] = 99;
    assert.deepEqual(owner.coefficients, [1, 2]);
  });

  it("refuses an owner without curvatures or plane slopes", () => {
    assert.throws(
      () => copySeamStation({ y: 5, coefficients: [1, 2], slopes: [0, 0] }, 1),
      /carries no jets/,
    );
    assert.throws(
      () => copySeamStation({ y: 5, coefficients: [1, 2], slopes: [0, 0], curvatures: [1, 1] }, 1),
      /carries no jets/,
    );
  });
});
