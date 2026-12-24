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
});
