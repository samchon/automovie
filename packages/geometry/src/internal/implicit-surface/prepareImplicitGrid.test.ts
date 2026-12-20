import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieImplicitRegion } from "@automovie/interface";

import { compactField } from "./compactField";
import { evaluateHermiteField } from "./evaluateHermiteField";
import { prepareImplicitGrid } from "./prepareImplicitGrid";

describe("prepareImplicitGrid", (): void => {
  test("every node matches the eager float32 field after the source is edited", (): void => {
    const source: IAutoMovieImplicitRegion = {
      centres: [1, -2, 3],
      alphas: new Float64Array([0.001]),
      betas: [-0.01, 0.005, 0.003],
      bounds: [-15, -15, -15, 16, 16, 16],
      radius: 10,
    };
    const read: (
      x: number, y: number, z: number, gradient?: Float64Array,
    ) => number = prepareImplicitGrid(source);
    const field: IAutoMovieImplicitRegion = structuredClone(source);
    source.centres.fill(10);
    source.alphas.fill(0);
    source.betas.fill(0);
    source.bounds.fill(0, 0, 3);
    source.radius = 1;
    const actual: Float64Array = new Float64Array(3);
    const normal: Float64Array = new Float64Array(3);
    const slope: Float64Array = new Float64Array(1);
    // Integer bounds place every sample exactly on a lattice node. Compare
    // to the analytic field rounded once at storage, before interpolation.
    for (let z: number = -15; z <= 16; ++z)
      for (let y: number = -15; y <= 16; ++y)
        for (let x: number = -15; x <= 16; ++x) {
          const d: number = evaluateHermiteField(field, x, y, z, normal);
          const expected: number = compactField(d, field.radius, slope);
          assert.equal(read(x, y, z, actual), Math.fround(expected));
          for (let axis: number = 0; axis < 3; ++axis)
            assert.equal(actual[axis], Math.fround(normal[axis]! * slope[0]!) + 0);
        }
    assert.equal(read(16.01, 0, 0, actual), 0);
    assert.equal(actual[0] + actual[1] + actual[2], 0);
    assert.equal(prepareImplicitGrid(source)(0, 0, 0), 0.5);
    assert.notEqual(read(0, 0, 0), 0.5);
  });
});
