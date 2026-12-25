import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { closestTriangleDistanceSquaredOracle } from "../test/engine/closestTriangleDistanceSquaredOracle";
import { closestPointOnTriangle } from "./closestPointOnTriangle";

/** The weights and squared distance of a point and triangle abc. */
function nearest(
  p: number[],
  a: number[],
  b: number[],
  c: number[],
): [number, number, number, number] {
  const weights: Float64Array = new Float64Array(3);
  const distance2: number = closestPointOnTriangle(
    p[0]!,
    p[1]!,
    p[2]!,
    a[0]!,
    a[1]!,
    a[2]!,
    b[0]!,
    b[1]!,
    b[2]!,
    c[0]!,
    c[1]!,
    c[2]!,
    weights,
  );
  return [weights[0]!, weights[1]!, weights[2]!, distance2];
}

/** The right triangle with legs of 2 m in z = 0. */
const A: number[] = [0, 0, 0];
const B: number[] = [2, 0, 0];
const C: number[] = [0, 2, 0];

describe("closestPointOnTriangle", () => {
  test("squares the height of a point that projects inside the face", () => {
    assert.deepEqual(nearest([0.5, 1, 3], A, B, C), [0.25, 0.25, 0.5, 9]);
  });

  test("reads each corner's region as that corner", () => {
    assert.deepEqual(nearest([-1, -1, 1], A, B, C), [1, 0, 0, 3]);
    assert.deepEqual(nearest([3, -1, 1], A, B, C), [0, 1, 0, 3]);
    assert.deepEqual(nearest([-1, 3, 1], A, B, C), [0, 0, 1, 3]);
  });

  test("reads each edge's region as its projection onto that edge", () => {
    assert.deepEqual(nearest([0.5, -1, 1], A, B, C), [0.75, 0.25, 0, 2]);
    assert.deepEqual(nearest([-1, 1.5, 1], A, B, C), [0.25, 0, 0.75, 2]);
    assert.deepEqual(nearest([2, 2, 1], A, B, C), [0, 0.5, 0.5, 3]);
    // On the edge itself, whose own region holds its boundary.
    assert.deepEqual(nearest([1, 0, -2], A, B, C), [0.5, 0.5, 0, 4]);
  });

  test("reads a triangle of no area as its nearest edge", () => {
    const far: number[] = [4, 0, 0];
    assert.equal(nearest([1, 0, 1], A, B, far)[3], 1);
    assert.equal(nearest([3, 0, 1], A, B, far)[3], 1);
    assert.equal(nearest([6, 0, 0], A, B, far)[3], 4);
    assert.deepEqual(nearest([1, 2, 2], A, A, A), [1, 0, 0, 9]);
    // Two corners at one place leave the edge to the third.
    for (const corners of [[A, A, C], [A, C, A], [C, A, A], [A, C, C], [C, A, C], [C, C, A]] as const)
      for (const [y, distance2] of [[-3, 9], [0, 0], [0.5, 0], [2, 0], [5, 9]]) {
        const found: number[] = nearest([0, y!, 0], ...corners);
        assert.equal(found[3], distance2);
        assert.equal(corners.reduce((sum: number, corner: number[], k: number): number => sum + found[k]! * corner[1]!, 0), Math.max(0, Math.min(2, y!)));
      }
  });

  test("agrees with an independent distance around a skew triangle", () => {
    const a: number[] = [0.3, -0.7, 1.1];
    const b: number[] = [1.9, 0.4, 0.2];
    const c: number[] = [-0.6, 1.3, 2.4];
    for (let x: number = -2; x <= 3; x += 0.5)
      for (let y: number = -2; y <= 3; y += 0.5)
        for (let z: number = -1; z <= 4; z += 1) {
          const p: number[] = [x, y, z];
          const [u, v, w, distance2]: [number, number, number, number] =
            nearest(p, a, b, c);
          const expected: number = closestTriangleDistanceSquaredOracle(
            p,
            a,
            b,
            c,
          );
          assert.ok(Math.abs(distance2 - expected) <= 1e-12 * (1 + expected));
          assert.ok(Math.abs(u + v + w - 1) <= 1e-15);
          const at: number[] = a.map(
            (value: number, axis: number): number =>
              u * value + v * b[axis]! + w * c[axis]! - p[axis]!,
          );
          assert.ok(
            Math.abs(at.reduce((s: number, d: number): number => s + d * d, 0) - expected) <=
              1e-12 * (1 + expected),
          );
        }
  });
});
