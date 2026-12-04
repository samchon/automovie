import { AutoMovieEngineSolidVector as Vector } from "@automovie/engine";

import { assert, describe, test } from "../../../../tooling/test-runner/src/support/unit.ts";

describe("solid vectors", () => {
  test("computes tuple algebra and honors signed cross product order", () => {
    const a: [number, number, number] = [1, 2, 3];
    const b: [number, number, number] = [4, -5, 6];
    assert.deepEqual(Vector.sum(), [0, 0, 0]);
    assert.deepEqual(Vector.sum(a, b, [0, 3, 1]), [5, 0, 10]);
    assert.deepEqual(Vector.add(a, b), [5, -3, 9]);
    assert.deepEqual(Vector.sub(a, b), [-3, 7, -3]);
    assert.deepEqual(Vector.scale(a, 2), [2, 4, 6]);
    assert.deepEqual(Vector.combine([[1, a], [2, b]]), [9, -8, 15]);
    assert.deepEqual(Vector.combine([]), [0, 0, 0]);
    assert.equal(Vector.dot(a, b), 12);
    assert.deepEqual(Vector.cross(a, b), [27, 6, -13]);
    assert.equal(Vector.distance([0, 0, 0], [2, 3, 6]), 7);
    assert.ok(Math.abs(Vector.norm(a) - Math.sqrt(14)) <= 1e-15);
    near(Vector.unit([0, 3, 4]), [0, 0.6, 0.8]);
    assert.equal(Vector.unit([0, 0, 0]), null);
  });

  test("solves non-symmetric and pivoted systems and reports singular rows", () => {
    near(Vector.solve3([2, 0, 0], [1, 3, 0], [0, 1, 4], [5, 7, 8]), [5 / 3, 5 / 3, 2]);
    assert.equal(Vector.solve3([1, 0, 0], [0, 1, 0], [1, 1, 0], [1, 2, 3]), null);
    near(Vector.solve2(2, 1, 4, 3, [3, 10]), [-0.5, 4]);
    assert.equal(Vector.solve2(1, 2, 2, 4, [1, 2]), null);
  });
});

function near(actual: readonly number[] | null, expected: readonly number[]): void {
  assert.ok(actual);
  assert.equal(actual.length, expected.length);
  actual.forEach((value, index) => assert.ok(Math.abs(value - expected[index]!) <= 1e-12));
}
