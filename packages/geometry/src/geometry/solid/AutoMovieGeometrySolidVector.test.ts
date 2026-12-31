import { AutoMovieGeometrySolidVector } from "./AutoMovieGeometrySolidVector";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

describe("solid vectors", () => {
  test("normalizes three finite components even when their length overflows", () => {
    const k = 1 / Math.sqrt(3);
    for (const value of [Number.MIN_VALUE, 1e308, Number.MAX_VALUE])
      near(AutoMovieGeometrySolidVector.unit([value, -value, value]), [k, -k, k]);
  });

  test("computes tuple algebra and honors signed cross product order", () => {
    const a: [number, number, number] = [1, 2, 3];
    const b: [number, number, number] = [4, -5, 6];
    assert.deepEqual(AutoMovieGeometrySolidVector.sum(), [0, 0, 0]);
    assert.deepEqual(AutoMovieGeometrySolidVector.sum(a, b, [0, 3, 1]), [5, 0, 10]);
    assert.deepEqual(AutoMovieGeometrySolidVector.add(a, b), [5, -3, 9]);
    assert.deepEqual(AutoMovieGeometrySolidVector.sub(a, b), [-3, 7, -3]);
    assert.deepEqual(AutoMovieGeometrySolidVector.scale(a, 2), [2, 4, 6]);
    assert.deepEqual(AutoMovieGeometrySolidVector.combine([[1, a], [2, b]]), [9, -8, 15]);
    assert.deepEqual(AutoMovieGeometrySolidVector.combine([]), [0, 0, 0]);
    assert.equal(AutoMovieGeometrySolidVector.dot(a, b), 12);
    assert.deepEqual(AutoMovieGeometrySolidVector.cross(a, b), [27, 6, -13]);
    assert.equal(AutoMovieGeometrySolidVector.distance([0, 0, 0], [2, 3, 6]), 7);
    assert.ok(Math.abs(AutoMovieGeometrySolidVector.norm(a) - Math.sqrt(14)) <= 1e-15);
    near(AutoMovieGeometrySolidVector.unit([0, 3, 4]), [0, 0.6, 0.8]);
    assert.equal(AutoMovieGeometrySolidVector.unit([0, 0, 0]), null);
  });

  test("keeps the algebraic identities of sums, products and length over 200 pairs", () => {
    for (let i: number = 0; i < 200; i++) {
      const a: [number, number, number] = [i - 101, (i % 17) / 3, (i % 13) - 8];
      const b: [number, number, number] = [(i % 7) / -9, i % 19, (i % 23) / 8];
      const k: number = (i - 41) / 7;
      // Commutation and sign are exact in binary64, up to the sign of zero.
      equal(AutoMovieGeometrySolidVector.add(a, b), AutoMovieGeometrySolidVector.add(b, a));
      equal(AutoMovieGeometrySolidVector.sub(a, b), AutoMovieGeometrySolidVector.scale(AutoMovieGeometrySolidVector.sub(b, a), -1));
      assert.equal(AutoMovieGeometrySolidVector.dot(a, b), AutoMovieGeometrySolidVector.dot(b, a));
      equal(AutoMovieGeometrySolidVector.cross(a, b), AutoMovieGeometrySolidVector.scale(AutoMovieGeometrySolidVector.cross(b, a), -1));
      // Scaling distributes over the dot product within rounding.
      assert.ok(Math.abs(AutoMovieGeometrySolidVector.dot(AutoMovieGeometrySolidVector.scale(a, k), b) - k * AutoMovieGeometrySolidVector.dot(a, b)) <= 1e-12 * Math.abs(k) * AutoMovieGeometrySolidVector.norm(a) * AutoMovieGeometrySolidVector.norm(b) + 1e-300);
      const scale: number = AutoMovieGeometrySolidVector.norm(a) * AutoMovieGeometrySolidVector.norm(b);
      // The cross product is orthogonal to both factors.
      const cross: [number, number, number] = AutoMovieGeometrySolidVector.cross(a, b);
      assert.ok(Math.abs(AutoMovieGeometrySolidVector.dot(cross, a)) <= 1e-12 * scale * AutoMovieGeometrySolidVector.norm(a) + 1e-300);
      assert.ok(Math.abs(AutoMovieGeometrySolidVector.dot(cross, b)) <= 1e-12 * scale * AutoMovieGeometrySolidVector.norm(b) + 1e-300);
      // Lagrange's identity: |a x b|^2 + (a . b)^2 = |a|^2 |b|^2.
      const lagrange: number = AutoMovieGeometrySolidVector.dot(cross, cross) + AutoMovieGeometrySolidVector.dot(a, b) ** 2;
      assert.ok(Math.abs(lagrange - scale * scale) <= 1e-12 * scale * scale);
      assert.ok(Math.abs(AutoMovieGeometrySolidVector.norm(a) ** 2 - AutoMovieGeometrySolidVector.dot(a, a)) <= 1e-12 * AutoMovieGeometrySolidVector.dot(a, a));
    }
  });

  test("rotates by Rodrigues' formula, exactly at no turn and not at all along the axis", () => {
    const a: [number, number, number] = [1, 2, 3];
    const z: [number, number, number] = [0, 0, 1];
    assert.deepEqual(AutoMovieGeometrySolidVector.rotate(a, [0, 0.6, 0.8], 0), a);
    near(AutoMovieGeometrySolidVector.rotate(a, z, Math.PI / 2), [-2, 1, 3]);
    near(AutoMovieGeometrySolidVector.rotate(a, z, -Math.PI / 2), [2, -1, 3]);
    for (const angle of [0.3, 2, -1]) near(AutoMovieGeometrySolidVector.rotate([0, 0, 5], z, angle), [0, 0, 5]);
  });

  test("solves non-symmetric and pivoted systems and reports singular rows", () => {
    for (const s of [1e-3, 1, 1e3]) {
      near(
        AutoMovieGeometrySolidVector.solve3([2 * s, 0, 0], [1 * s, 3 * s, 0], [0, 1 * s, 4 * s], [5 * s, 7 * s, 8 * s]),
        [5 / 3, 5 / 3, 2],
      );
      assert.equal(AutoMovieGeometrySolidVector.solve3([1 * s, 0, 0], [0, 1 * s, 0], [1 * s, 1 * s, 0], [1, 2, 3]), null);
      near(AutoMovieGeometrySolidVector.solve2(2 * s, 1 * s, 4 * s, 3 * s, [3 * s, 10 * s]), [-0.5, 4]);
      assert.equal(AutoMovieGeometrySolidVector.solve2(1 * s, 2 * s, 2 * s, 4 * s, [1, 2]), null);
      // Distance, unit, sum, combine, and multi-axis Rodrigues rotation across scales.
      assert.ok(Math.abs(AutoMovieGeometrySolidVector.distance([s, 0, 0], [s, 3 * s, 4 * s]) - 5 * s) <= 1e-11 * s);
      near(AutoMovieGeometrySolidVector.unit([0, -3 * s, 4 * s]), [0, -0.6, 0.8]);
      assert.equal(AutoMovieGeometrySolidVector.unit([0, 0, 0]), null);
      near(AutoMovieGeometrySolidVector.sum([s, -s, 0], [-s, 2 * s, 3 * s]), [0, s, 3 * s]);
      near(AutoMovieGeometrySolidVector.combine([[2, [s, 0, -s]], [-3, [0, s, s]]]), [2 * s, -3 * s, -5 * s]);
      near(AutoMovieGeometrySolidVector.rotate([s, 0, 0], [0, 1, 0], Math.PI / 2), [0, 0, -s]);
      near(AutoMovieGeometrySolidVector.rotate([0, s, 0], [1, 0, 0], Math.PI / 2), [0, 0, s]);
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
