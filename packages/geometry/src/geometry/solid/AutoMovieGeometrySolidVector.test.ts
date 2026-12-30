import { AutoMovieGeometrySolidVector as Vector } from "./AutoMovieGeometrySolidVector";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

describe("solid vectors", () => {
  test("normalizes three finite components even when their length overflows", () => {
    const k = 1 / Math.sqrt(3);
    for (const value of [Number.MIN_VALUE, 1e308, Number.MAX_VALUE])
      near(Vector.unit([value, -value, value]), [k, -k, k]);
  });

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

  test("keeps the algebraic identities of sums, products and length over 200 pairs", () => {
    for (let i: number = 0; i < 200; i++) {
      const a: [number, number, number] = [i - 101, (i % 17) / 3, (i % 13) - 8];
      const b: [number, number, number] = [(i % 7) / -9, i % 19, (i % 23) / 8];
      const k: number = (i - 41) / 7;
      // Commutation and sign are exact in binary64, up to the sign of zero.
      equal(Vector.add(a, b), Vector.add(b, a));
      equal(Vector.sub(a, b), Vector.scale(Vector.sub(b, a), -1));
      assert.equal(Vector.dot(a, b), Vector.dot(b, a));
      equal(Vector.cross(a, b), Vector.scale(Vector.cross(b, a), -1));
      // Scaling distributes over the dot product within rounding.
      assert.ok(Math.abs(Vector.dot(Vector.scale(a, k), b) - k * Vector.dot(a, b)) <= 1e-12 * Math.abs(k) * Vector.norm(a) * Vector.norm(b) + 1e-300);
      const scale: number = Vector.norm(a) * Vector.norm(b);
      // The cross product is orthogonal to both factors.
      const cross: [number, number, number] = Vector.cross(a, b);
      assert.ok(Math.abs(Vector.dot(cross, a)) <= 1e-12 * scale * Vector.norm(a) + 1e-300);
      assert.ok(Math.abs(Vector.dot(cross, b)) <= 1e-12 * scale * Vector.norm(b) + 1e-300);
      // Lagrange's identity: |a x b|^2 + (a . b)^2 = |a|^2 |b|^2.
      const lagrange: number = Vector.dot(cross, cross) + Vector.dot(a, b) ** 2;
      assert.ok(Math.abs(lagrange - scale * scale) <= 1e-12 * scale * scale);
      assert.ok(Math.abs(Vector.norm(a) ** 2 - Vector.dot(a, a)) <= 1e-12 * Vector.dot(a, a));
    }
  });

  test("rotates by Rodrigues' formula, exactly at no turn and not at all along the axis", () => {
    const a: [number, number, number] = [1, 2, 3];
    const z: [number, number, number] = [0, 0, 1];
    assert.deepEqual(Vector.rotate(a, [0, 0.6, 0.8], 0), a);
    near(Vector.rotate(a, z, Math.PI / 2), [-2, 1, 3]);
    near(Vector.rotate(a, z, -Math.PI / 2), [2, -1, 3]);
    for (const angle of [0.3, 2, -1]) near(Vector.rotate([0, 0, 5], z, angle), [0, 0, 5]);
  });

  test("solves non-symmetric and pivoted systems and reports singular rows", () => {
    for (const s of [1e-3, 1, 1e3]) {
      near(
        Vector.solve3([2 * s, 0, 0], [1 * s, 3 * s, 0], [0, 1 * s, 4 * s], [5 * s, 7 * s, 8 * s]),
        [5 / 3, 5 / 3, 2],
      );
      assert.equal(Vector.solve3([1 * s, 0, 0], [0, 1 * s, 0], [1 * s, 1 * s, 0], [1, 2, 3]), null);
      near(Vector.solve2(2 * s, 1 * s, 4 * s, 3 * s, [3 * s, 10 * s]), [-0.5, 4]);
      assert.equal(Vector.solve2(1 * s, 2 * s, 2 * s, 4 * s, [1, 2]), null);
      // Distance, unit, sum, combine, and multi-axis Rodrigues rotation across scales.
      assert.ok(Math.abs(Vector.distance([s, 0, 0], [s, 3 * s, 4 * s]) - 5 * s) <= 1e-11 * s);
      near(Vector.unit([0, -3 * s, 4 * s]), [0, -0.6, 0.8]);
      assert.equal(Vector.unit([0, 0, 0]), null);
      near(Vector.sum([s, -s, 0], [-s, 2 * s, 3 * s]), [0, s, 3 * s]);
      near(Vector.combine([[2, [s, 0, -s]], [-3, [0, s, s]]]), [2 * s, -3 * s, -5 * s]);
      near(Vector.rotate([s, 0, 0], [0, 1, 0], Math.PI / 2), [0, 0, -s]);
      near(Vector.rotate([0, s, 0], [1, 0, 0], Math.PI / 2), [0, 0, s]);
    }
  });
});

/** Components equal as numbers, so that zero matches negative zero. */
function equal(actual: readonly number[], expected: readonly number[]): void {
  assert.ok(actual.length === expected.length && actual.every((value, index) => value === expected[index]), `${actual} vs ${expected}`);
}

function near(actual: readonly number[] | null, expected: readonly number[]): void {
  assert.ok(actual);
  assert.equal(actual.length, expected.length);
  actual.forEach((value, index) => assert.ok(Math.abs(value - expected[index]!) <= 1e-12));
}
