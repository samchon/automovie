import { AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IGearTie } from "./IGearTie";
import { directEffort } from "./directEffort";
import { independentTies } from "./independentTies";
import { leastTransfer } from "./leastTransfer";
import { prepareTied } from "./prepareTied";
import { prepareTransfers } from "./prepareTransfers";
import { shareTied } from "./shareTied";

const gives = (coordinate: number, raising: number, lowering: number = raising) => ({ coordinate, raising, lowering });
const tie = (...factors: readonly number[]): IGearTie => ({ coordinates: [...factors.keys()], factors });

/** A share that the numbers tell. */
function told(share: number | null): number {
  assert.ok(share !== null);
  return share;
}

test.each([
  // The follower gives nothing, so the coupling passes its 30 on as 60, and the leader bears 70 of 100.
  ["a follower without a strength", [10, 30], [gives(0, 100), gives(1, 0)], tie(1, -0.5), 0.7],
  ["two that share one load", [100, 0], [gives(0, 100), gives(1, 100)], tie(1, 1), 0.5],
  ["one that is stronger one way", [90, 0], [gives(0, 60, 1), gives(1, 30, 1)], tie(1, -1), 1],
  ["two that need no strength", [40, -20], [gives(0, 100), gives(1, 100)], tie(1, -0.5), 0],
  ["two followers that ask for different loads", [10, 10], [gives(0, 0), gives(1, 0), gives(2, 5)], tie(1, 0.5, 1), Infinity],
] as const)("one coupling between %s gives the share that the whole program finds", (_, loads, strengths, coupling, share) => {
  const all: Float64Array = Float64Array.from([...loads, 0]);
  const one: number = told(shareTied(all, strengths, [coupling]));
  assert.ok(share === one || Math.abs(one - share) <= 1e-12, `${one} for ${share}`);
  // The same coupling stated twice leaves the question as it is and takes the whole program. A third coordinate that bears nothing keeps it open.
  const third = strengths.length > 2 ? strengths : [...strengths, gives(2, 1)];
  const both: number = told(shareTied(all, third, [coupling, coupling]));
  // The program ends where the square of the share is right to a billionth, so near 0 the share is right to its root alone.
  assert.ok(share === both || Math.abs(both - share) <= 1e-4, `${both} for ${share}`);
});

test("an independent set of transfers and a duplicate have different load shares", () => {
  const strengths = [gives(0, 100), gives(1, 100)];
  const first = Float64Array.of(1, -1);
  const share = (row: Float64Array) => directEffort(Float64Array.of(100, 0), {
    alone: [], together: strengths, ties: independentTies([first, row]),
  });
  assert.equal(share(first), 0.5);
  assert.equal(share(Float64Array.of(1, 1)), 0);
});

test("one transfer basis takes a new direction and refuses a changed row or an infeasible side", () => {
  const solver = prepareTransfers();
  const ties = [tie(1, -1, 0), tie(0, 1, -1)];
  const working = { alone: [], together: [gives(0, 1), gives(1, 2), gives(2, 1)], ties };
  let builds = 0;
  const counted: typeof solver = {
    read: solver.read,
    remember: (rows, primal) => {
      ++builds;
      return solver.remember(rows, primal);
    },
  };
  const first = Float64Array.of(1, 0, 0);
  const next = Float64Array.of(1, 0.5, 0);
  assert.equal(directEffort(first, working, counted), 0.25);
  assert.equal(directEffort(next, working, counted), 0.375);
  assert.equal(builds, 1);
  const opposite = Float64Array.of(-1, 0, 0);
  assert.equal(directEffort(opposite, working, counted), 0.25);
  assert.equal(builds, 2);
  const changed = { ...working, together: [gives(0, 1), gives(1, 6), gives(2, 1)] };
  assert.equal(directEffort(opposite, changed, counted), 0.125);
  assert.equal(builds, 3);
  assert.equal(solver.remember([
    { indices: [0], weights: [1], lower: 0, upper: null },
    { indices: [0], weights: [-1], lower: null, upper: -1 },
    { indices: [0], weights: [-1], lower: null, upper: -1 },
  ], [1, 0]), null);
});

test("a rounded peak nominates opposite constraints but only an exact equilibrium certifies it", () => {
  const transfers = prepareTransfers();
  const rows = [
    { indices: [0], weights: [1], lower: 0, upper: null },
    { indices: [0, 1], weights: [-1, -1], lower: null, upper: -1 },
    { indices: [0, 1], weights: [-1, 1], lower: null, upper: 1 },
    { indices: [0, 1], weights: [-7, 1], lower: null, upper: 0 },
    { indices: [0, 1], weights: [-7, -1], lower: null, upper: 0 },
  ];
  assert.equal(transfers.remember(rows, [0.1250000002358512, 0.875]), 0.125);
  assert.equal(transfers.read(rows, 2), 0.125);
  assert.equal(transfers.remember(rows, [0.125, -0.875]), null);
  assert.equal(transfers.read(rows, 2), null);
});

test("one transfer basis keeps an exact peak through different load positions", () => {
  for (const n of [3, 5]) {
    const transfers = prepareTransfers();
    const strengths = Array.from({ length: n }, (_, i) => gives(i, i === 1 ? 9 - n : 1));
    const ties = Array.from({ length: n - 1 }, (_, i) => ({ coordinates: [i, i + 1], factors: [1, -1] }));
    let builds = 0;
    for (let i = 0; i < n; ++i) {
      const loads = new Float64Array(n);
      loads[i] = 1;
      // Transfers sum to zero. All strengths together give eight, so a
      // unit load anywhere needs one eighth of each strength.
      assert.equal(shareTied(loads, strengths, ties, {
        read: transfers.read,
        remember: (rows, primal) => {
          ++builds;
          return transfers.remember(rows, primal);
        },
      }), 0.125);
    }
    assert.equal(builds, 1);
  }
});

test("a tied group visits each reachable row once and stops at a held coordinate", () => {
  for (const n of [8, 16]) {
    let visits = 0;
    const rows = Array.from({ length: n }, (_, i) => ({
      get coordinates() { ++visits; return [i, i + 1]; },
    }));
    const reach = prepareTied(rows, (i) => i === n / 2);
    assert.equal(visits, n);
    assert.deepEqual(reach([0]), Array.from({ length: n / 2 }, (_, i) => i));
    assert.equal(visits, n + n / 2);
    assert.deepEqual(reach([n]), Array.from({ length: n / 2 }, (_, i) => n - i));
    assert.equal(visits, n * 2);
  }
});

test("the peak of ordered load lines takes a linear number of line reads", () => {
  for (const n of [2, 8, 257]) {
    let reads = 0;
    const lines = Array.from({ length: 2 * n + 1 }, (_, i): [number, number] => {
      const slope = i - n;
      const line: [number, number] = [slope === 0 ? 0 : 1, slope];
      Object.defineProperty(line, 1, { get() { ++reads; return slope; } });
      return line;
    });
    assert.equal(leastTransfer(lines, -Infinity, Infinity), 1);
    // In increasing slope order a sort scans the run, then the envelope
    // and the final value each visit every line once.
    assert.ok(reads >= lines.length && reads <= 6 * lines.length);
  }
  const flat: [number, number][] = [[0, 0], [1, 0], [0, -1], [0, 1], [0, 1]];
  assert.equal(leastTransfer(flat, -1, 1), 1);
  assert.equal(leastTransfer(flat, 2, 2), 2);
  assert.equal(leastTransfer(flat, -3, -2), 2);
});

test("opposite load lines keep their crossing where their difference passes the greatest number", () => {
  // Both lines meet the zero line at 1. The sum of their slopes is beyond binary64.
  const huge = 1e308;
  const lines = (): [number, number][] => [[0, 0], [huge, -huge], [-huge, huge]];
  for (const order of [[0, 1, 2], [2, 1, 0], [1, 2, 0]]) {
    const mixed = order.map((index) => lines()[index]!);
    assert.equal(leastTransfer(mixed, 0, 2), 0);
  }
  assert.equal(leastTransfer(lines(), -Infinity, Infinity), 0);
  // On either side of the crossing one line is as high as its distance from there.
  assert.equal(leastTransfer(lines(), 0, 0.5), huge / 2);
  assert.ok(Math.abs(leastTransfer(lines(), 1.5, 2)! / huge - 0.5) < 1e-12);
  // At 2.5 the slope alone passes the range, and its line has 1.5e308.
  assert.ok(Math.abs(leastTransfer(lines(), 2.5, 3)! / huge - 1.5) < 1e-12);
  // At 4 the share itself is beyond the range.
  assert.equal(leastTransfer(lines(), 4, 4), Infinity);
  // The smallest strengths give the same lines through the loads of one coupling.
  const weak = [gives(0, 1e-308), gives(1, 1e-308)];
  assert.equal(shareTied(Float64Array.of(1, -1), weak, [tie(1, -1)]), 0);
});

test("a load line or a witness beyond the range tells no share", () => {
  assert.equal(leastTransfer([[0, 0], [Infinity, -1]], 0, 1), null);
  assert.equal(leastTransfer([[0, 0], [1, -Infinity]], 0, 1), null);
  assert.equal(leastTransfer([[0, 0]], Infinity, Infinity), null);
  const lost = [gives(0, 1e-310), gives(1, 1e-310)];
  const loads = Float64Array.of(1, -1);
  assert.equal(shareTied(loads, lost, [tie(1, -1)]), null);
  assert.equal(directEffort(loads, { alone: [], together: lost, ties: [tie(1, -1)] }), null);
});

test("one transfer reads each coordinate once after finding its group", () => {
  for (const n of [2, 8, 257]) {
    let reads = 0;
    const coordinates = Array.from({ length: n }, (_, index) => index);
    const strengths = coordinates.map((coordinate) => gives(coordinate, 1));
    const factors = coordinates.map((i) => (i + 1) / n);
    const loads = Float64Array.from(coordinates, (i) => i % 2 ? -1 : 1);
    for (const index of coordinates)
      Object.defineProperty(coordinates, index, { get: () => (++reads, index) });
    // Both signs are tight at zero. The last case has 132,355 crossings.
    assert.equal(shareTied(loads, strengths, [{ coordinates, factors }]), 1);
    assert.equal(reads, n + 1);
  }
});

test("parallel, repeated and one-sided load lines keep their bounds", () => {
  const loads = Float64Array.of(1, 3, 2);
  const all = [gives(0, 1), gives(1, 1), gives(2, 2)];
  assert.equal(shareTied(loads, all, tieList()), 1);
  assert.equal(shareTied(loads, [gives(0, 1, 0), ...all.slice(1)], tieList()), 2);
  assert.equal(shareTied(loads, all, [tie(1, 1, 0)]), 1);

  function tieList(): IGearTie[] {
    return [{ coordinates: [0, 1, 2, 0], factors: [0.5, 1, 1, 0.5] }];
  }
});

test("two free transfers agree with the linear peak objective", () => {
  for (const second of [tie(0, 1, -1), tie(1, -1, 0)]) for (const strength of [1, 0]) {
    const loads = Float64Array.of(3, 0, 0);
    const ties = [tie(1, -1, 0), second];
    const share = told(shareTied(loads, [0, 1, 2].map((i) => gives(i, strength)), ties));
    const linear = AutoMovieGeometryMath.solveQuadraticProgram({
      diagonal: [0, 0, 0], linear: [1, 0, 0],
      rows: [
        { indices: [0], weights: [1], lower: 0, upper: null },
        ...[0, 1, 2].flatMap((i) => [1, -1].map((sign) => ({
          indices: [0, 1, 2],
          weights: [-strength / 3, ...ties.map(({ factors }) => sign * factors[i]!)],
          lower: null, upper: sign * loads[i]! / 3,
        }))),
      ],
    });
    if (!strength) {
      assert.equal(share, Infinity);
      assert.notEqual(linear.status, 1);
    } else {
      assert.equal(linear.status, 1);
      const expected = second.factors[0] === 0 ? 1 : 1.5;
      assert.ok(Math.abs(share - expected) < 1e-8);
      assert.ok(Math.abs(linear.primal[0]! - expected) < 1e-8);
    }
  }
});
