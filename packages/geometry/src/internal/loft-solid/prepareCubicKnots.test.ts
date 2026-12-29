import assert from "node:assert/strict";
import { test } from "vitest";

import type { ICubicKnots } from "./ICubicKnots";
import { prepareCubicKnots } from "./prepareCubicKnots";

/** The bend at every knot, and the value and slope at each place, of the cubic through these values. */
function draw(
  { starts, weigh }: ICubicKnots, values: readonly number[], places: readonly (readonly [number, number])[],
): number[][] {
  const { value, slope } = weigh(places);
  return [starts, value, slope].map((rows) =>
    rows.map((row) => row.reduce((sum, weight, k) => sum + weight * values[k]!, 0)));
}

function near(drawn: readonly number[][], asked: readonly number[][]): void {
  asked.forEach((row, i) => {
    assert.equal(drawn[i]!.length, row.length);
    row.forEach((wanted, k) => assert.ok(Math.abs(drawn[i]![k]! - wanted) < 1e-12, `${JSON.stringify(drawn)} instead of ${JSON.stringify(asked)}`));
  });
}

test("a cubic with open ends runs through its values and has no bend there", () => {
  // From 0 to 1 it is 1.5 x - x^3 / 2, and its reflection from 1 to 2.
  near(
    draw(prepareCubicKnots([0, 1, 2]), [0, 1, 0], [[0, 0], [0, 0.5], [1, 0], [1, 0.5]]),
    [[0, -3, 0], [0, 0.6875, 1, 0.6875], [1.5, 1.125, 0, -1.125]],
  );
});

test("a corner ends the curves on both of its sides", () => {
  near(
    draw(prepareCubicKnots([0, 1, 2], undefined, [1]), [0, 1, 0], [[0, 0.25], [0, 1], [1, 0], [1, 0.75]]),
    [[0, 0, 0], [0.25, 1, 1, 0.25], [1, 1, -1, -1]],
  );
});

test("a turn keeps a straight side straight and an evenly bent one even", () => {
  // Up to the turn at 2 the line 3 x, and from there the parabola 6 + (x - 2)^2 through the ring of knots.
  const curve = (x: number): number => x <= 2 ? 3 * x : 6 + (x - 2) ** 2;
  const values: number[] = [0, 1, 2, 3, 4.5, 6].map(curve);
  const { starts, ends, weigh } = prepareCubicKnots([0, 1, 2, 3, 4.5, 6], 7, [], [0, 2]);
  const sum = (row: Float64Array): number => row.reduce((total, weight, k) => total + weight * values[k]!, 0);
  // The straight side lies between both turns, so the bend is nought on it at each of them.
  for (const none of [starts[0]!, starts[1]!, ends[2]!]) assert.ok(Math.abs(sum(none)) < 1e-12);
  const { value, slope } = weigh([[0, 0.5], [1, 0.5], [1, 1], [2, 0]]);
  [1.5, 4.5, 6, 6].forEach((wanted, k) => assert.ok(Math.abs(sum(value[k]!) - wanted) < 1e-12, `${sum(value[k]!)}`));
  for (const k of [0, 1, 2]) assert.ok(Math.abs(sum(slope[k]!) - 3) < 1e-12);

  // Two parabolas that meet in a turn, each of which another turn ends.
  const bent = (x: number): number => x <= 3 ? x * x : 9 - 2 * (x - 3) ** 2;
  const knots: number[] = [0, 1, 3, 4, 6];
  const both = prepareCubicKnots(knots, undefined, [], [0, 2, 4]).weigh([[0, 0.5], [1, 0.25], [2, 0.5], [3, 0.75]]).value;
  [0.5, 1.5, 3.5, 5.5].forEach((x, k) => {
    const drawn: number = both[k]!.reduce((total, weight, i) => total + weight * bent(knots[i]!), 0);
    assert.ok(Math.abs(drawn - bent(x)) < 1e-12, `${drawn} instead of ${bent(x)} at ${x}`);
  });
});

test("a period closes the curve", () => {
  // At the top and the foot 4 m = -12 while the bend at the crossings is zero.
  near(
    draw(prepareCubicKnots([0, 1, 2, 3], 4), [1, 0, -1, 0], [[0, 0.5], [3, 0.5], [0, 0]]),
    [[-3, 0, 3, 0], [0.6875, 0.6875, 1], [-1.125, 1.125, 0]],
  );
});

test("tridiagonal and cyclic solves satisfy M*X=R in O(n^2) operations across open, periodic, corner and turn splines", () => {
  const verifySystem = (
    knots: readonly number[],
    period: number | undefined,
    corners: readonly number[],
    turns: readonly number[],
  ): number => {
    const n: number = knots.length;
    let ops: number = 0;
    const { starts } = prepareCubicKnots(knots, period, corners, turns, (count) => {
      ops = count;
    });
    const at = (i: number): number =>
      period === undefined
        ? knots[i]!
        : knots[((i % n) + n) % n]! + period * Math.floor(i / n);
    const wrap = (i: number): number => ((i % n) + n) % n;
    for (let i: number = 0; i < n; ++i) {
      if (turns.includes(i)) continue;
      if (corners.includes(i) || (period === undefined && (i === 0 || i === n - 1))) {
        for (let col: number = 0; col < n; ++col) assert.equal(starts[i]![col], 0);
        continue;
      }
      const before: number = at(i) - at(i - 1);
      const after: number = at(i + 1) - at(i);
      const prev: number = wrap(i - 1);
      const next: number = wrap(i + 1);
      const prevTurn: boolean = turns.includes(prev);
      const nextTurn: boolean = turns.includes(next);
      for (let col: number = 0; col < n; ++col) {
        const lhs: number =
          (prevTurn ? before * starts[i]![col]! : before * starts[prev]![col]!) +
          2 * (before + after) * starts[i]![col]! +
          (nextTurn ? after * starts[i]![col]! : after * starts[next]![col]!);
        let rhs: number = 0;
        if (prev === col) rhs += 6 / before;
        if (i === col) rhs -= 6 / before + 6 / after;
        if (next === col) rhs += 6 / after;
        assert.ok(
          Math.abs(lhs - rhs) < 1e-11 * (1 + Math.abs(rhs)),
          `residual ${Math.abs(lhs - rhs)} at row ${i}, col ${col}`,
        );
      }
    }
    return ops;
  };
  const n: number = 48;
  const uneven: number[] = Array.from({ length: n }, (_, i) => i * 1.1 + 0.15 * ((i * 7) % 5));
  const openOps: number = verifySystem(uneven, undefined, [], []);
  const periodicOps: number = verifySystem(uneven, uneven[n - 1]! + 1.3, [], []);
  const brokenOps: number = verifySystem(uneven, uneven[n - 1]! + 1.3, [5, 29], [14, 38]);
  const periodic2Ops: number = verifySystem([0, 1.4], 3.1, [], []);
  // O(n) factorization stays well under 6*n (dense n×n elimination took ~n^2 and Gauss-Jordan > n^3 / 2).
  assert.ok(openOps > 0 && openOps <= 6 * n, `openOps=${openOps}`);
  assert.ok(periodicOps > 0 && periodicOps <= 8 * n, `periodicOps=${periodicOps}`);
  assert.ok(brokenOps > 0 && brokenOps <= 6 * n, `brokenOps=${brokenOps}`);
  assert.ok(periodic2Ops > 0);
});

test("factored solve and O(1) span evaluation match dense weigh across open, periodic, corners, turns and tiny spacing in O(n) ops", () => {
  const cases: readonly {
    readonly name: string;
    readonly knots: readonly number[];
    readonly period: number | undefined;
    readonly corners: readonly number[];
    readonly turns: readonly number[];
  }[] = [
    { name: "open-32", knots: Array.from({ length: 32 }, (_, i) => i * 1.1 + 0.1 * ((i * 5) % 3)), period: undefined, corners: [], turns: [] },
    { name: "open-64", knots: Array.from({ length: 64 }, (_, i) => i * 1.1 + 0.1 * ((i * 5) % 3)), period: undefined, corners: [], turns: [] },
    { name: "periodic-32", knots: Array.from({ length: 32 }, (_, i) => i * 1.05), period: 32 * 1.05, corners: [], turns: [] },
    { name: "periodic-64", knots: Array.from({ length: 64 }, (_, i) => i * 1.05), period: 64 * 1.05, corners: [], turns: [] },
    { name: "corners-turns", knots: Array.from({ length: 24 }, (_, i) => i * 0.9 + (i === 10 ? 1e-5 : 0)), period: 24 * 0.9 + 1, corners: [4, 15], turns: [0, 9, 19] },
    { name: "periodic-2", knots: [0, 1.3], period: 3.0, corners: [], turns: [] },
  ];
  const opsByName: Map<string, number> = new Map();
  for (const c of cases) {
    const n: number = c.knots.length;
    let ops: number = 0;
    const cubic: ICubicKnots = prepareCubicKnots(c.knots, c.period, c.corners, c.turns, (count) => {
      ops = count;
    });
    opsByName.set(c.name, ops);
    const values: Float64Array = new Float64Array(3 * n);
    for (let i: number = 0; i < n; ++i) {
      values[3 * i] = Math.sin(i * 0.37) + 0.2 * i;
      values[3 * i + 1] = Math.cos(i * 0.29) - 0.1 * i;
      values[3 * i + 2] = Math.sin(i * 0.19) * Math.cos(i * 0.11);
    }
    const places: [number, number][] = Array.from({ length: c.period === undefined ? n - 1 : n }, (_, i) => [
      i,
      0.37,
    ]);
    const solved = cubic.solve!(values, 3);
    const outVal: Float64Array = new Float64Array(3 * places.length);
    const outSlo: Float64Array = new Float64Array(3 * places.length);
    cubic.evaluate!(values, solved.starts, solved.ends, 3, places, outVal, outSlo);

    const dense = cubic.weigh(places, true);
    for (let p: number = 0; p < places.length; ++p) {
      const wVal: Float64Array = dense.value[p]!;
      const wSlo: Float64Array = dense.slope[p]!;
      for (let ch: number = 0; ch < 3; ++ch) {
        let refVal: number = 0;
        let refSlo: number = 0;
        for (let k: number = 0; k < n; ++k) {
          const vk: number = values[3 * k + ch]!;
          refVal += wVal[k]! * vk;
          refSlo += wSlo[k]! * vk;
        }
        assert.ok(
          Math.abs(outVal[3 * p + ch]! - refVal) <= 1e-11 * (1 + Math.abs(refVal)),
          `${c.name} val[${p},${ch}]: ${outVal[3 * p + ch]} vs ${refVal}`,
        );
        assert.ok(
          Math.abs(outSlo[3 * p + ch]! - refSlo) <= 1e-10 * (1 + Math.abs(refSlo)),
          `${c.name} slo[${p},${ch}]: ${outSlo[3 * p + ch]} vs ${refSlo}`,
        );
      }
    }
  }
  // Factor ops scale linearly O(n) from 32 -> 64 (ratio ~2x, never quadratic ~4x).
  assert.ok(opsByName.get("open-64")! <= 2.2 * opsByName.get("open-32")!);
  assert.ok(opsByName.get("periodic-64")! <= 2.2 * opsByName.get("periodic-32")!);
});
