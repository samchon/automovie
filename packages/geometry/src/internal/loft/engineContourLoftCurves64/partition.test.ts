import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { AutoMovieCubicBezierControls3 } from "@automovie/interface";

import { partition } from "./partition";
import type { IAutoMovieContourLoftCurves64 } from "../../../geometry/curve/IAutoMovieContourLoftCurves64";

/** An arch whose inner controls sit 3 mm off its chord along X. */
const arch: AutoMovieCubicBezierControls3 = [
  [0, 0, 0],
  [0, 3, 0],
  [3, 3, 0],
  [3, 0, 0],
];

describe("partition", () => {
  test("keeps a leaf whose inner controls are within tolerance of its chord", () => {
    const leaf: IAutoMovieContourLoftCurves64.ILeaf = { net: arch.map((p) => [...p]), start: 0, end: 1, depth: 0 };
    const pieces: IAutoMovieContourLoftCurves64.ILeaf[] = partition(leaf, 3);
    assert.equal(pieces.length, 1);
    assert.equal(pieces[0], leaf);
  });

  test("halves a leaf until each half is flat, recording the half paths", () => {
    // Each half's inner controls lie 0.83 and 0.62 mm off its chord.
    const pieces: IAutoMovieContourLoftCurves64.ILeaf[] = partition(
      { original: arch, path: 0, start: 0, end: 1, depth: 0 },
      1,
    );
    assert.deepEqual(
      pieces.map((leaf) => [leaf.start, leaf.end, leaf.depth, leaf.path]),
      [
        [0, 0.5, 1, 0],
        [0.5, 1, 1, 1],
      ],
    );
    assert.deepEqual(pieces[0]!.net, [
      [0, 0, 0],
      [0, 1.5, 0],
      [0.75, 2.25, 0],
      [1.5, 2.25, 0],
    ]);
    assert.deepEqual(pieces[1]!.net, [
      [1.5, 2.25, 0],
      [2.25, 2.25, 0],
      [3, 1.5, 0],
      [3, 0, 0],
    ]);
  });

  test("keeps a leaf whose controls leave the tolerance while its curve does not", () => {
    // Both controls stand 1 mm off the chord. The curve's height 3 t (1 - t) peaks at 0.75 mm.
    const leaf: IAutoMovieContourLoftCurves64.ILeaf = {
      net: [
        [0, 0, 0],
        [1, 1, 0],
        [2, 1, 0],
        [3, 0, 0],
      ],
      start: 0,
      end: 1,
      depth: 0,
    };
    let highest: number = 0;
    for (let i: number = 0; i <= 1000; ++i) {
      const t: number = i / 1000;
      const s: number = 1 - t;
      const [, first, second] = leaf.net!;
      highest = Math.max(highest, 3 * s * s * t * first![1] + 3 * s * t * t * second![1]);
    }
    assert.ok(Math.abs(highest - 0.75) <= 1e-12);
    for (const tolerance of [0.751, 0.8, 0.999]) assert.deepEqual(partition(leaf, tolerance), [leaf]);
    // The curve itself leaves a smaller tolerance.
    assert.ok(partition(leaf, 0.749).length > 1);
  });

  test("keeps a constant leaf whole although its chord has no length", () => {
    const leaf: IAutoMovieContourLoftCurves64.ILeaf = {
      net: [
        [1, 1, 1],
        [1, 1, 1],
        [1, 1, 1],
        [1, 1, 1],
      ],
      start: 0,
      end: 1,
      depth: 0,
    };
    assert.deepEqual(partition(leaf, 1), [leaf]);
  });

  test("refuses a nonpositive tolerance, an empty interval and unresolved paths", () => {
    const leaf: IAutoMovieContourLoftCurves64.ILeaf = { original: arch, path: 0, start: 0, end: 1, depth: 0 };
    assert.throws(() => partition(leaf, 0), /positive chord tolerance/);
    assert.throws(() => partition({ ...leaf, end: 0 }, 1), /increasing source restriction/);
    assert.throws(() => partition({ ...leaf, depth: 31, path: 0 }, 1), /increasing source restriction/);
    assert.throws(() => partition({ ...leaf, path: undefined }, 1), /half-path metadata is unresolved/);
    assert.throws(() => partition({ ...leaf, path: 1 }, 1), /half-path metadata is unresolved/);
  });

  test("short-circuits second chord distance on failing control and skips constant check on noncollapsed chord", () => {
    // 1. Accepted non-collapsed leaf: p[0] != p[3] and p[1] == p[0] so old `constant` reads through p[1] into p[2].
    let acceptedP2Reads: number = 0;
    const flatP2: [number, number, number] = new Proxy<[number, number, number]>([2, 0.1, 0], {
      get(target, prop): unknown {
        if (prop === "0" || prop === "1" || prop === "2") ++acceptedP2Reads;
        return Reflect.get(target, prop, target);
      },
    });
    const flatLeaf: IAutoMovieContourLoftCurves64.ILeaf = {
      net: [[0, 0, 0], [0, 0, 0], flatP2, [3, 0, 0]],
      start: 0,
      end: 1,
      depth: 0,
    };
    const flatPieces = partition(flatLeaf, 1);
    assert.equal(flatPieces.length, 1);
    // One distance needs the three coordinates once. Two reads of each leave room for another
    // formula, but not for the constant check on top of it.
    assert.ok(acceptedP2Reads >= 3 && acceptedP2Reads <= 6, `accepted p[2] reads ${acceptedP2Reads}`);

    // 2. Failing leaf where p[1] already exceeds the tolerance: the distance of p[2] must be skipped before the split.
    // At the root the split copies p[2] with one read per coordinate. The pieces hold plain arrays.
    let failingP2Reads: number = 0;
    const bentP2: [number, number, number] = new Proxy<[number, number, number]>([3, 3, 0], {
      get(target, prop): unknown {
        if (prop === "0" || prop === "1" || prop === "2") ++failingP2Reads;
        return Reflect.get(target, prop, target);
      },
    });
    const bentPieces = partition(
      { net: [[0, 0, 0], [0, 3, 0], bentP2, [3, 0, 0]], start: 0, end: 1, depth: 0 },
      1,
    );
    assert.equal(bentPieces.length, 2);
    // A second distance and a constant check would add to the reads of the split.
    assert.ok(failingP2Reads <= 6, `expected <= 6 reads on skipped p[2], got ${failingP2Reads}`);

    // 3. Positive control: coincident endpoints forming a non-constant loop MUST still split!
    const loopPieces = partition(
      { net: [[0, 0, 0], [0, 0.2, 0], [0.2, 0.2, 0], [0, 0, 0]], start: 0, end: 1, depth: 0 },
      1,
    );
    assert.ok(loopPieces.length >= 2);
  });

  test("enforces an explicit leaf subdivision budget instead of recursing toward 2^30 leaves", () => {
    const leaf: IAutoMovieContourLoftCurves64.ILeaf = {
      original: arch,
      path: 0,
      start: 0,
      end: 1,
      depth: 0,
    };
    // At 1e-12 mm tolerance, arch would otherwise require depth 21 (> 2 million leaves).
    assert.throws(() => partition(leaf, 1e-12), /leaf subdivision budget/);
    // Tighter explicit budget trips before exhausting default budget, while normal tolerance succeeds.
    assert.throws(() => partition(leaf, 1e-3, 8), /leaf subdivision budget/);
    assert.ok(partition(leaf, 1e-3).length > 8);
  });

  test("distinguishes exact leaf budget L vs L-1, numeric depth limit, unresolved phase midpoint, and reversing rim (#8181)", () => {
    // Reversing 1D rim whose inner controls fold outside its chord [0, 3].
    const reversingRim: AutoMovieCubicBezierControls3 = [
      [0, 0, 0],
      [5, 0, 0],
      [-2, 0, 0],
      [3, 0, 0],
    ];
    const rimLeaf: IAutoMovieContourLoftCurves64.ILeaf = {
      original: reversingRim,
      path: 0,
      start: 0,
      end: 1,
      depth: 0,
    };
    const exactPieces: IAutoMovieContourLoftCurves64.ILeaf[] = partition(rimLeaf, 0.25);
    const L: number = exactPieces.length;
    assert.ok(L >= 4);
    assert.equal(partition(rimLeaf, 0.25, L).length, L);
    assert.throws(() => partition(rimLeaf, 0.25, L - 1), /leaf subdivision budget/);

    // Numeric depth limit at depth 30 (budget is ample, depth trips first).
    assert.throws(
      () => partition({ net: arch.map((p) => [...p]), start: 0, end: 1, depth: 30 }, 0.1, 64),
      /numeric subdivision limit/,
    );

    // Unrepresentable phase midpoint (depth is 0, budget is ample, binary64 midpoint collapses).
    assert.throws(
      () =>
        partition(
          { net: arch.map((p) => [...p]), start: 1, end: 1 + Number.EPSILON, depth: 0 },
          0.1,
          64,
        ),
      /phase is unresolved/,
    );
  });
});
