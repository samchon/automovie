import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { AutoMovieCubicBezierControls3 } from "@automovie/interface";

import { controls } from "./controls";
import type { IAutoMovieContourLoftCurves64 } from "../../../geometry/curve/IAutoMovieContourLoftCurves64";

/** A linear cubic along X with controls at thirds, so halves stay exact. */
const line: AutoMovieCubicBezierControls3 = [
  [0, 0, 0],
  [1, 0, 0],
  [2, 0, 0],
  [3, 0, 0],
];

describe("controls", () => {
  test("returns a materialized net as is", () => {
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
    assert.equal(controls(leaf), leaf.net);
  });

  test("rebuilds a half-path restriction high bit first and leaves the leaf unchanged", () => {
    const first: IAutoMovieContourLoftCurves64.ILeaf = Object.freeze({
      original: line,
      path: 0,
      start: 0,
      end: 0.5,
      depth: 1,
    });
    // A frozen leaf throws at any write. A second read rebuilds the same net.
    for (let read: number = 0; read < 2; ++read)
      assert.deepEqual(controls(first), [
        [0, 0, 0],
        [0.5, 0, 0],
        [1, 0, 0],
        [1.5, 0, 0],
      ]);
    assert.equal(first.net, undefined);
    // Path 0b10: the second half, then its first half.
    const quarter: IAutoMovieContourLoftCurves64.ILeaf = { original: line, path: 2, start: 0.5, end: 0.75, depth: 2 };
    assert.deepEqual(controls(quarter), [
      [1.5, 0, 0],
      [1.75, 0, 0],
      [2, 0, 0],
      [2.25, 0, 0],
    ]);
  });

  test("leaves the original cubic untouched at depth zero", () => {
    const leaf: IAutoMovieContourLoftCurves64.ILeaf = { original: line, path: 0, start: 0, end: 1, depth: 0 };
    const net = controls(leaf);
    assert.deepEqual(net, line);
    assert.notEqual(net[0], line[0]);
  });

  test("refuses a leaf without its generating restriction", () => {
    for (const leaf of [
      { start: 0, end: 1, depth: 0 },
      { original: line, start: 0, end: 1, depth: 0 },
      { original: line, path: 2, start: 0, end: 1, depth: 1 },
      { original: line, path: -1, start: 0, end: 1, depth: 1 },
      { original: line, path: 0, start: 0, end: 1, depth: 31 },
    ] satisfies IAutoMovieContourLoftCurves64.ILeaf[])
      assert.throws(() => controls(leaf), /Source leaf lacks its generating restriction/);
  });
});
