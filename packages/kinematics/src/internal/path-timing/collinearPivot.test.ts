import { AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { collinearPivot } from "./collinearPivot";

describe("collinearPivot", () => {
  test("carries parallel vectors by the one with the largest component", () => {
    const vectors = [[1, 2, 0], [2, 4, 0], [-3, -6, 0]];
    assert.deepEqual(collinearPivot(vectors), { carrier: vectors[2], axis: 1 });
  });

  test("tells vectors on two lines apart", () => {
    assert.equal(collinearPivot([[1, 0, 0], [0, 1, 0]]), null);
    // One part in 2^40 off the line is off the line.
    assert.equal(collinearPivot([[1, 1, 0], [1, 1 + 2 ** -40, 0]]), null);
  });

  test("has no line for vectors that do not move and proves none by products that overflow", () => {
    assert.equal(collinearPivot([[0, 0, 0], [0, 0, 0]]), null);
    assert.equal(collinearPivot([[1e200, 1e200, 0]]), null);
  });

  test("does not mistake underflowing perpendicular tiny vectors for one line", () => {
    assert.equal(collinearPivot([[1e-170, 0, 0], [0, 1e-170, 0]]), null);
    const vectors = [[1e-170, 2e-170, 0], [2e-170, 4e-170, 0]];
    assert.deepEqual(collinearPivot(vectors), { carrier: vectors[1], axis: 1 });
  });

  test("rescales nonzero subnormal products before comparing them", () => {
    const s = AutoMovieGeometryMath.pow(2, -537);
    assert.equal(collinearPivot([[s, s, 0], [s, 0.75 * s, 0]]), null);
    const parallel = [[s, s, 0], [2 * s, 2 * s, 0]];
    assert.deepEqual(collinearPivot(parallel), { carrier: parallel[1], axis: 0 });
  });
});
