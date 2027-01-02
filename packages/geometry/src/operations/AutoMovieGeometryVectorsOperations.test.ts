import assert from "node:assert/strict";
import { describe, test } from "vitest";

import * as Vectors from "./AutoMovieGeometryVectorsOperations";

describe("AutoMovieGeometryVectorsOperations", (): void => {
  test("operates on Float64Array, subarrays, readonly arrays and 3-tuples with exact identities", (): void => {
    const packed: Float64Array = Float64Array.of(1, 2, 3, 4, -5, 6);
    const a: Float64Array = packed.subarray(0, 3);
    const b: Float64Array = packed.subarray(3, 6);
    const tuple: readonly [number, number, number] = [2, -1, 0.5];

    assert.equal(Vectors.dot(a, b), 1 * 4 + 2 * -5 + 3 * 6);
    assert.deepEqual(Vectors.cross(a, b), [27, 6, -13]);
    assert.equal(Vectors.dot(Vectors.cross(a, b), a), 0);
    assert.equal(Vectors.dot(Vectors.cross(a, b), b), 0);
    assert.deepEqual(Vectors.add(a, tuple), [3, 1, 3.5]);
    assert.deepEqual(Vectors.subtract(a, b), [-3, 7, -3]);
    assert.deepEqual(Vectors.scale(a, -2), [-2, -4, -6]);
    assert.ok(Math.abs(Vectors.norm([3, 4, 12]) - 13) <= 1e-14);
    assert.ok(Math.abs(Vectors.distance([1, 2, 3], [4, 6, 15]) - 13) <= 1e-14);

    const u = Vectors.unit(new Float64Array([3, 4, 12]));
    assert.ok(u !== null);
    assert.ok(Math.abs(Vectors.norm(u) - 1) <= 1e-14);
    assert.ok(Math.abs(u[0] - 3 / 13) <= 1e-14);
    assert.ok(Math.abs(u[1] - 4 / 13) <= 1e-14);
    assert.ok(Math.abs(u[2] - 12 / 13) <= 1e-14);
    assert.equal(Vectors.unit([0, 0, 0]), null);
    const large = Vectors.unit([1e308, 1e308, 1e308]);
    assert.ok(large !== null);
    assert.ok(Math.abs(large[0] - Math.sqrt(1 / 3)) <= 1e-14);
    // The length overflows but each component of the direction is representable.
    const direction = Vectors.unit([1.5e308, 1.5e308, 1.5e308]);
    assert.ok(direction !== null);
    for (const component of direction)
      assert.ok(Math.abs(component - 1 / Math.sqrt(3)) <= 1e-14);
  });
});
