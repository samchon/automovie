import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { advanceGarmentPair } from "./advanceGarmentPair";
import { classifyGarmentPair } from "./classifyGarmentPair";
import { differentiateGarmentCross } from "./differentiateGarmentCross";
import { differentiateGarmentPair } from "./differentiateGarmentPair";
import { measureGarmentPair } from "./measureGarmentPair";
import { prepareGarmentBarrier } from "./prepareGarmentBarrier";
import { projectSemidefinite } from "./projectSemidefinite";
import { readGarmentPair } from "./readGarmentPair";

const FIRST: readonly number[] = [0, 1, 2, 3];

function relative(edges: boolean, points: readonly number[]): Float64Array {
  const y: Float64Array = new Float64Array(9);
  readGarmentPair(edges, FIRST, points, y);
  return y;
}

/** Poses whose closest features are known by construction, after IPC Toolkit's distance type tests. */
const POINTS: readonly (readonly [number, readonly number[]])[] = [
  [6, [0.2, 0.5, 0.2, 0, 0, 0, 1, 0, 0, 0, 0, 1]],
  [0, [-0.3, 0.5, -0.3, 0, 0, 0, 1, 0, 0, 0, 0, 1]],
  [1, [1.6, 0.5, -0.1, 0, 0, 0, 1, 0, 0, 0, 0, 1]],
  [2, [-0.1, 0.5, 1.6, 0, 0, 0, 1, 0, 0, 0, 0, 1]],
  [3, [0.4, 0.5, -0.3, 0, 0, 0, 1, 0, 0, 0, 0, 1]],
  [4, [0.8, 0.5, 0.9, 0, 0, 0, 1, 0, 0, 0, 0, 1]],
  [5, [-0.3, 0.5, 0.4, 0, 0, 0, 1, 0, 0, 0, 0, 1]],
];
const EDGES: readonly (readonly [number, readonly number[]])[] = [
  [8, [-1, 0, 0, 1, 0, 0, 0.1, 0.5, -1, 0.1, 0.5, 1]],
  [0, [0, 0, 0, 1, 0, 0.2, -0.3, 0.4, -0.3, -1, 0.5, -2]],
  [1, [0, 0, 0, 1, 0, 0.2, -1, 0.5, -2, -0.3, 0.4, -0.3]],
  [3, [1, 0, 0.2, 0, 0, 0, -0.3, 0.4, -0.3, -1, 0.5, -2]],
  [4, [1, 0, 0.2, 0, 0, 0, -1, 0.5, -2, -0.3, 0.4, -0.3]],
  [2, [0, 0, 0, 1, 0, 0, -0.3, 0.4, -1, -0.3, 0.4, 1]],
  [5, [1, 0, 0, 0, 0, 0, -0.3, 0.4, -1, -0.3, 0.4, 1]],
  [6, [-0.3, 0.4, -1, -0.3, 0.4, 1, 0, 0, 0, 1, 0, 0]],
  [7, [-0.3, 0.4, -1, -0.3, 0.4, 1, 1, 0, 0, 0, 0, 0]],
];

/** Squared distance by exhaustive search over both features' parameters. */
function search(edges: boolean, p: readonly number[]): number {
  const n: number = 200;
  let least: number = Infinity;
  for (let i: number = 0; i <= n; ++i)
    for (let j: number = 0; j <= (edges ? n : n - i); ++j) {
      const s: number = i / n;
      const t: number = j / n;
      let square: number = 0;
      for (let k: number = 0; k < 3; ++k) {
        const first: number = edges ? p[k]! + s * (p[3 + k]! - p[k]!) : p[k]!;
        const second: number = edges ? p[6 + k]! + t * (p[9 + k]! - p[6 + k]!)
          : p[3 + k]! + s * (p[6 + k]! - p[3 + k]!) + t * (p[9 + k]! - p[3 + k]!);
        square += (first - second) ** 2;
      }
      least = Math.min(least, square);
    }
  return least;
}

describe("garmentBarrier", () => {
  it("classifies every closest feature and measures its distance", () => {
    for (const [edges, cases] of [[false, POINTS], [true, EDGES]] as const)
      for (const [type, points] of cases) {
        const y: Float64Array = relative(edges, points);
        assert.equal(classifyGarmentPair(edges, y), type);
        const square: number = measureGarmentPair(edges, type, y);
        const sampled: number = search(edges, points);
        // The search samples the features 1/200 apart.
        assert.ok(square <= sampled + 1e-12 && Math.sqrt(sampled) - Math.sqrt(square) < 0.01);
      }
  });

  it("differentiates each distance, as the source's derivative tests do", () => {
    const h: number = 1e-5;
    for (const [edges, cases] of [[false, POINTS], [true, EDGES]] as const)
      for (const [type, points] of cases) {
        const y: Float64Array = relative(edges, points);
        const gradient: Float64Array = new Float64Array(9);
        const hessian: Float64Array = new Float64Array(81);
        const square: number = differentiateGarmentPair(edges, type, y, gradient, hessian);
        assert.ok(nclose(square, measureGarmentPair(edges, type, y), 1e-12));
        for (let i: number = 0; i < 9; ++i) {
          const up: Float64Array = y.slice();
          const down: Float64Array = y.slice();
          up[i]! += h;
          down[i]! -= h;
          assert.ok(nclose(gradient[i]!, (measureGarmentPair(edges, type, up) -
            measureGarmentPair(edges, type, down)) / (2 * h), 1e-8), `${edges} ${type} ${i}`);
          const high: Float64Array = new Float64Array(9);
          const low: Float64Array = new Float64Array(9);
          differentiateGarmentPair(edges, type, up, high, new Float64Array(81));
          differentiateGarmentPair(edges, type, down, low, new Float64Array(81));
          for (let j: number = 0; j < 9; ++j)
            assert.ok(nclose(hessian[9 * i + j]!, (high[j]! - low[j]!) / (2 * h), 1e-7), `${edges} ${type} ${i} ${j}`);
        }
      }
  });

  it("differentiates the squared cross product of two edges", () => {
    const y: Float64Array = Float64Array.from([0.3, -0.2, 0.9, 0.4, 0.1, 0.7, 0, 0, 0]);
    const gradient: Float64Array = new Float64Array(9);
    const hessian: Float64Array = new Float64Array(81);
    differentiateGarmentCross(y, gradient, hessian);
    const h: number = 1e-5;
    for (let i: number = 0; i < 6; ++i) {
      const up: Float64Array = y.slice();
      const down: Float64Array = y.slice();
      up[i]! += h;
      down[i]! -= h;
      const high: Float64Array = new Float64Array(9);
      const low: Float64Array = new Float64Array(9);
      const a: number = differentiateGarmentCross(up, high, new Float64Array(81));
      const b: number = differentiateGarmentCross(down, low, new Float64Array(81));
      assert.ok(nclose(gradient[i]!, (a - b) / (2 * h), 1e-8));
      for (let j: number = 0; j < 9; ++j)
        assert.ok(nclose(hessian[9 * i + j]!, (high[j]! - low[j]!) / (2 * h), 1e-8));
    }
  });

  it("clamps only the negative eigenvalues of a symmetric matrix", () => {
    for (const n of [3, 6, 9]) {
      const a: Float64Array = new Float64Array(n * n);
      for (let i: number = 0; i < n; ++i)
        for (let j: number = 0; j <= i; ++j) {
          a[n * i + j] = Math.sin(7 * i + 13 * j + n);
          a[n * j + i] = a[n * i + j]!;
        }
      const upper: Float64Array = a.slice();
      const vectors: Float64Array = new Float64Array(n * n);
      const values: Float64Array = new Float64Array(3 * n);
      projectSemidefinite(n, upper, vectors, values);
      assert.ok(values.subarray(0, n).some((x) => x < 0) && values.subarray(0, n).some((x) => x > 0));
      for (let k: number = 0; k < n; ++k)
        for (let i: number = 0; i < n; ++i) {
          let before: number = 0;
          let after: number = 0;
          for (let j: number = 0; j < n; ++j) {
            before += a[n * i + j]! * vectors[n * j + k]!;
            after += upper[n * i + j]! * vectors[n * j + k]!;
          }
          assert.ok(nclose(before, values[k]! * vectors[n * i + k]!, 1e-13));
          assert.ok(nclose(after, Math.max(0, values[k]!) * vectors[n * i + k]!, 1e-13));
        }
    }
  });

  it("differentiates the stored barrier, also between nearly parallel edges", () => {
    const activation: number = 0.8;
    const offset: number = 0.2;
    const barrier = prepareGarmentBarrier(activation);
    const h: number = 1e-6;
    for (const [edges, cases] of [[false, POINTS], [true, EDGES]] as const)
      for (const [type, points] of cases)
        for (const parallel of edges ? [0, 20] : [0]) {
          const pairs = [{ vertices: [0, 1, 2, 3] as const, edges, type, offset, parallel }];
          const at = (i: number, dx: number): number => {
            const moved: number[] = [...points];
            moved[i]! += dx;
            return barrier.energy(pairs, moved)!;
          };
          const force: Float64Array = new Float64Array(12);
          const blocks: Map<string, number[]> = new Map();
          barrier.differentiate(pairs, points, (i, x, y, z): void => {
            force[3 * i]! += x;
            force[3 * i + 1]! += y;
            force[3 * i + 2]! += z;
          }, (row, column, values): void => {
            assert.ok(row >= column);
            blocks.set(`${row}:${column}`, [...values]);
          });
          assert.ok(at(0, 0) > 0, `${edges} ${type} ${parallel}: ${at(0, 0)}`);
          for (let i: number = 0; i < 12; ++i)
            assert.ok(nclose(force[i]!, (at(i, h) - at(i, -h)) / (2 * h), 1e-7), `${edges} ${type} ${i}`);
          // The projection keeps every curvature along any direction.
          const direction: number[] = points.map((_, i) => Math.sin(3 * i + 1));
          let projected: number = 0;
          for (const [key, values] of blocks) {
            const [row, column] = key.split(":").map(Number) as [number, number];
            for (let p: number = 0; p < 3; ++p)
              for (let q: number = 0; q < 3; ++q)
                projected += (row === column ? 1 : 2) * values[3 * p + q]! *
                  direction[3 * row + p]! * direction[3 * column + q]!;
          }
          const along = (t: number): number =>
            barrier.energy(pairs, points.map((x, i) => x + t * direction[i]!))!;
          const step: number = 1e-4;
          const exact: number = (along(step) - 2 * along(0) + along(-step)) / step ** 2;
          assert.ok(projected >= exact - 1e-3 * (1 + Math.abs(exact)), `${edges} ${type}: ${projected} < ${exact}`);
          assert.ok(projected >= 0);
        }
  });

  it("refuses to store energy at or inside the offset", () => {
    const barrier = prepareGarmentBarrier(0.1);
    const points: readonly number[] = POINTS[0]![1];
    const pair = { vertices: [0, 1, 2, 3] as const, edges: false, type: 6, parallel: 0 };
    assert.equal(barrier.energy([{ ...pair, offset: 0.5 }], points), null);
    assert.equal(barrier.energy([{ ...pair, offset: 0.6 }], points), null);
    assert.equal(barrier.energy([{ ...pair, offset: 0.3 }], points), 0);
  });

  it("finds triangle edge and collinear segment contacts, and lets a sliding pair pass", () => {
    const point: readonly number[] = [0.5, -0.5, 0.1, 0, 0, 0, 1, 0, 0, 0, 1, 0];
    const cross: readonly number[] = [0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
    const start: number = Math.hypot(0, 0.5, 0.1);
    const target: number = 0.1 + 0.1 * (start - 0.1);
    const reach: number = 0.5 - Math.sqrt(target * target - 0.01);
    assert.ok(nclose(advanceGarmentPair(false, FIRST, point, cross, 0.1, 1), reach, 1e-6));
    const left: readonly number[] = [0, 0, 0, 1, 0, 0, 2, 0, 0, 3, 0, 0];
    const slide: readonly number[] = [0, 0, 0, 0, 0, 0, -2, 0, 0, -2, 0, 0];
    const gap: number = 1 - (0.1 + 0.1 * (1 - 0.1));
    assert.ok(nclose(advanceGarmentPair(true, FIRST, left, slide, 0.1, 1), gap / 2, 1e-6));
    const near: readonly number[] = [0.2, 0.100000001, 0.2, 0, 0, 0, 1, 0, 0, 0, 0, 1];
    const along: readonly number[] = [0.5, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
    assert.equal(advanceGarmentPair(false, FIRST, near, along, 0.1, 1), 1);
  });

  it("stops a moving pair before its offset and admits a clear path", () => {
    // Head-on point: the gap of 0.5 closes to a tenth of the free 0.4.
    const point: readonly number[] = POINTS[0]![1];
    const fall: number[] = [0, -1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
    const time: number = advanceGarmentPair(false, FIRST, point, fall, 0.1, 1);
    assert.ok(time > 0.3 && time < 0.4, String(time));
    assert.equal(advanceGarmentPair(false, FIRST, point, fall, 0.1, 0.2), 0.2);
    // Common translation cannot close any distance.
    assert.equal(advanceGarmentPair(false, FIRST, point, [0, -9, 0, 0, -9, 0, 0, -9, 0, 0, -9, 0], 0.1, 1), 1);
    const cross: readonly number[] = EDGES[0]![1];
    const lift: number[] = [0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0];
    const touch: number = advanceGarmentPair(true, FIRST, cross, lift, 0.1, 1);
    assert.ok(touch > 0.3 && touch < 0.4, String(touch));
    // A pair already inside its offset admits no motion.
    assert.equal(advanceGarmentPair(false, FIRST, point, fall, 0.5, 1), 0);
  });
});
