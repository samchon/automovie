import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { powerOfTwo } from "../binary64/binary64Operations/powerOfTwo";
import { closestTriangleDistanceSquaredOracle } from "../test/engine/closestTriangleDistanceSquaredOracle";
import { countLeastUnits } from "../test/engine/countLeastUnits";
import { exactTriangleSquareOracle } from "../test/engine/exactTriangleSquareOracle";
import { closestPointOnTriangle } from "./closestPointOnTriangle";

/** The weights and squared distance of a point and triangle abc. */
function nearest(
  p: number[],
  a: number[],
  b: number[],
  c: number[],
  weights: Float64Array = new Float64Array(3),
): [number, number, number, number] {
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

const ORDERS = [[0, 1, 2], [1, 2, 0], [2, 0, 1], [0, 2, 1], [2, 1, 0], [1, 0, 2]] as const;

/** A place by its lengths along a tilted sliver, across it and off its plane, three unit directions at right angles. */
function tilted(s: number, t: number, off: number): number[] {
  return [0.48 * s + 0.8 * t - 0.36 * off, 0.6 * s + 0.8 * off, 0.64 * s - 0.6 * t - 0.48 * off];
}

/**
 * Whether a squared distance and the point that two weights name both lie within
 * `2^-40 s²` of the exact least square, compared in whole numbers.
 */
function holdsBound(p: number[], corners: readonly number[][], v: number, w: number, distance2: number): boolean {
  const { numerator, denominator } = exactTriangleSquareOracle(p, corners);
  const [a, b, c] = corners as [number[], number[], number[]];
  let size: number = 0;
  let named: bigint = 0n;
  for (let axis: number = 0; axis < 3; ++axis) {
    size += Math.abs(p[axis]! - a[axis]!) + Math.abs(b[axis]! - a[axis]!) + Math.abs(c[axis]! - a[axis]!);
    const from: bigint = countLeastUnits(a[axis]!);
    const way: bigint = ((countLeastUnits(p[axis]!) - from) << 1074n) -
      countLeastUnits(v) * (countLeastUnits(b[axis]!) - from) -
      countLeastUnits(w) * (countLeastUnits(c[axis]!) - from);
    named += way * way;
  }
  // The named square counts in 2^-4296, the oracle in 2^-2148 and a double in 2^-1074.
  const allowed: bigint = (countLeastUnits(size * size) * denominator) << 3222n;
  return [named, countLeastUnits(distance2) << 3222n].every((square) => {
    const apart: bigint = square * denominator - (numerator << 2148n);
    return (apart < 0n ? -apart : apart) << 40n <= allowed;
  });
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

  test("reads every region alike at sizes whose fourth powers leave the range", () => {
    const regions: readonly (readonly [number[], number[], number])[] = [
      [[0.5, 1, 3], [0.25, 0.25, 0.5], 9],
      [[-1, -1, 1], [1, 0, 0], 3],
      [[3, -1, 1], [0, 1, 0], 3],
      [[-1, 3, 1], [0, 0, 1], 3],
      [[0.5, -1, 1], [0.75, 0.25, 0], 2],
      [[-1, 1.5, 1], [0.25, 0, 0.75], 2],
      [[2, 2, 1], [0, 0.5, 0.5], 3],
    ];
    for (const exponent of [-1000, -700, -300, 300, 700, 1000]) {
      const size: number = powerOfTwo(exponent);
      const scaled = (corner: number[]): number[] => corner.map((value) => value * size);
      for (const [point, weights, distance2] of regions)
        assert.deepEqual(
          nearest(scaled(point), scaled(A), scaled(B), scaled(C)),
          // The square itself can leave the range, and then reads zero or infinity.
          [...weights, distance2 * size * size],
          `2^${exponent} ${point}`,
        );
    }
  });

  test("keeps the weights where the corners or the way to the point overflow", () => {
    const most: number = Number.MAX_VALUE;
    // The edge from A to B is twice the greatest number long, and its middle is asked.
    assert.deepEqual(nearest([0, 0, 0], [-most, 0, 0], [most, 0, 0], [0, most, 0]), [0.5, 0.5, 0, 0]);
    // A point at infinity reads the corner or the edge that faces it.
    assert.deepEqual(nearest([Infinity, 0, 1], A, B, C), [0, 1, 0, Infinity]);
    assert.deepEqual(nearest([-Infinity, 0, 0], A, B, C), [1, 0, 0, Infinity]);
    assert.deepEqual(nearest([0, Infinity, 0], A, B, C), [0, 0, 1, Infinity]);
  });

  test("names a point of a tilted sliver seen from far, where its area drowns in rounding", () => {
    for (const height of [1e-6, 1e-7, 1e-8])
      for (const middle of [0.1, 0.5, 0.9]) {
        const corners: readonly number[][] = [tilted(0, 0, 0), tilted(middle, height, 0), tilted(1, 0, 0)];
        for (const [i, j, k] of ORDERS)
          for (let step: number = 1; step < 40; ++step) {
            const s: number = step / 40;
            const depth: number = height * Math.min(s / middle, (1 - s) / (1 - middle));
            const [u, v, w, distance2] = nearest(tilted(s, depth / 3, 10), corners[i]!, corners[j]!, corners[k]!);
            const label: string = `${height} ${middle} ${i}${j}${k} ${s}: ${u} ${v} ${w}`;
            assert.ok([u, v, w].every((weight) => weight >= 0 && weight <= 1), label);
            assert.ok(Math.abs(u + v + w - 1) <= 1e-15, label);
            // It lies 10 m off the plane, and no point of the sliver is more than 1 m aside.
            assert.ok(distance2 >= 100 * (1 - 1e-12) && distance2 <= 101 * (1 + 1e-12), label);
          }
      }
  });

  test("holds its bound against exact squares on tilted slivers, where the plain terms miss it", () => {
    let missed: number = 0;
    for (const height of [1e-3, 1e-5, 1e-7])
      // Without a middle the first edge is as short as the sliver is thin.
      for (const middle of [0, 0.1, 0.5]) {
        const sliver: readonly number[][] = [tilted(0, 0, 0), tilted(middle, height, 0), tilted(1, 0, 0)];
        for (const order of ORDERS) {
          const corners: number[][] = order.map((k) => sliver[k]!);
          const [a, b, c] = corners as [number[], number[], number[]];
          for (const off of [1e-3, 1, 10])
            for (let step: number = 1; step < 12; ++step) {
              const s: number = step / 12;
              const depth: number = height * Math.min(s / middle, (1 - s) / (1 - middle));
              // Over the inside, beside the long edge and beside the two others.
              for (const t of [depth / 3, -height, 2 * height]) {
                const p: number[] = tilted(s, t, off);
                const [, v, w, distance2] = nearest(p, a, b, c);
                assert.ok(holdsBound(p, corners, v, w, distance2), `${height} ${middle} ${order} ${off} ${s} ${t}`);
                const plain: readonly [number, number] | null = readPlainTerms(p, a, b, c);
                if (plain !== null && !holdsBound(p, corners, ...plain, distance2)) ++missed;
              }
            }
        }
      }
    assert.ok(missed > 0);

    /** The weights of B and C from differences of products alone, where they name a point of the face. */
    function readPlainTerms(p: number[], a: number[], b: number[], c: number[]): readonly [number, number] | null {
      const less = (x: number[], y: number[]): number[] => x.map((value, axis) => value - y[axis]!);
      const dot = (x: number[], y: number[]): number => x[0]! * y[0]! + x[1]! * y[1]! + x[2]! * y[2]!;
      const [ab, ac] = [less(b, a), less(c, a)];
      const [atA, atB, atC] = [a, b, c].map((corner): [number, number] => {
        const way: number[] = less(p, corner);
        return [dot(ab, way), dot(ac, way)];
      }) as [[number, number], [number, number], [number, number]];
      const va: number = atB[0] * atC[1] - atC[0] * atB[1];
      const vb: number = atC[0] * atA[1] - atA[0] * atC[1];
      const vc: number = atA[0] * atB[1] - atB[0] * atA[1];
      const total: number = va + vb + vc;
      return va >= 0 && vb >= 0 && vc >= 0 && total > 0 ? [vb / total, vc / total] : null;
    }
  });

  test("reads a sliver alike at sizes whose fourth powers leave the range", () => {
    const corners: readonly number[][] = [tilted(0, 0, 0), tilted(0.5, 1e-7, 0), tilted(1, 0, 0)];
    for (let step: number = 1; step < 40; ++step) {
      const p: number[] = tilted(step / 40, 2e-9, 10);
      const expected: number[] = nearest(p, corners[0]!, corners[1]!, corners[2]!);
      for (const exponent of [-300, 300]) {
        const size: number = powerOfTwo(exponent);
        const [q, a, b, c] = [p, ...corners].map((place) => place.map((value) => value * size));
        const found: number[] = nearest(q!, a!, b!, c!);
        assert.deepEqual(found, [...expected.slice(0, 3), expected[3]! * size * size], `2^${exponent} ${step}`);
      }
    }
  });

  test("asks whole numbers for a sliver alone", () => {
    // The exact projection replaces all three provisional weights in the caller's buffer.
    let writes: number = 0;
    const weights: Float64Array = new Proxy(new Float64Array(3), {
      set(target, key, value: number): boolean {
        ++writes;
        return Reflect.set(target, key, value);
      },
    });
    function corrections(p: number[], a: number[], b: number[], c: number[]): number {
      writes = 0;
      const [, v, w, distance2] = nearest(p, a, b, c, weights);
      assert.ok(holdsBound(p, [a, b, c], v, w, distance2));
      assert.ok(writes === 3 || writes === 6);
      return writes / 3 - 1;
    }
    const a: number[] = tilted(0, 0, 0);
    const b: number[] = tilted(1, 0.1, 0);
    const c: number[] = tilted(0.3, 0.8, 0);
    for (const off of [0, 1e-3, 1, 100])
      for (let s: number = -0.5; s <= 1.5; s += 0.125)
        for (let t: number = -0.5; t <= 1.5; t += 0.125)
          assert.equal(corrections(tilted(s, t, off), a, b, c), 0);

    let replaced: number = 0;
    const sliver: readonly number[][] = [a, tilted(0.5, 1e-7, 0), tilted(1, 0, 0)];
    for (const [i, j, k] of ORDERS)
      for (let step: number = 1; step < 40; ++step)
        replaced += corrections(tilted(step / 40, 2e-9, 10), sliver[i]!, sliver[j]!, sliver[k]!);
    assert.ok(replaced > 0);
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
