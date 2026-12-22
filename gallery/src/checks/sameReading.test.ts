import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { sameReading } from "./sameReading";

describe("sameReading", () => {
  test("compares dense arrays, sparse arrays, typed arrays, signed zero and NaN by bits", () => {
    assert.equal(sameReading([1, 2, 3], [1, 2, 3]), true);
    assert.equal(sameReading([0], [-0]), false);
    assert.equal(sameReading([Number.NaN], [Number.NaN]), true);
    assert.equal(sameReading([1, 2], [1, 2, 3]), false);
    assert.equal(sameReading([1, 2], { 0: 1, 1: 2 }), false);

    const sparseA: unknown[] = new Array(3);
    sparseA[0] = 1;
    sparseA[2] = 3;
    const sparseB: unknown[] = new Array(3);
    sparseB[0] = 1;
    sparseB[2] = 3;
    assert.equal(sameReading(sparseA, sparseB), true);
    assert.equal(sameReading(sparseA, [1, undefined, 3]), false);

    assert.equal(sameReading(new Float64Array([1, -0]), new Float64Array([1, -0])), true);
    assert.equal(sameReading(new Float64Array([1, 0]), new Float64Array([1, -0])), false);
    assert.equal(sameReading(new Int16Array([1]), new Int32Array([1])), false);
    assert.equal(sameReading({ a: [1, { b: 2 }] }, { a: [1, { b: 2 }] }), true);
    assert.equal(sameReading({ a: [1, { b: 2 }] }, { a: [1, { b: 3 }] }), false);
  });
});
