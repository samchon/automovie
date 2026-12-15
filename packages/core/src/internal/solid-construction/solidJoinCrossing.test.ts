
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { solidJoinCrossing } from "./solidJoinCrossing";

describe("solidJoinCrossing", () => {
  test("finds the first pair of properly crossing edges", () => {
    // The bow tie (0,0) (2,2) (2,0) (0,2) crosses its edges 0 and 2 at (1, 1).
    assert.deepEqual(solidJoinCrossing([[0, 0], [2, 2], [2, 0], [0, 2]], true), [0, 2]);
  });

  test("finds the crossing of an open chain without its closing edge", () => {
    assert.deepEqual(solidJoinCrossing([[0, 0], [2, 2], [2, 0], [0, 2]], false), [0, 2]);
  });

  test("reads a simple ring and a simple open chain as uncrossed", () => {
    assert.equal(solidJoinCrossing([[0, 0], [2, 0], [2, 2], [0, 2]], true), null);
    assert.equal(solidJoinCrossing([[0, 0], [2, 0], [2, 2], [0, 2]], false), null);
  });

  test("skips adjacent edges, the closing pair and touching ends", () => {
    // The open chain's last edge only touches the first edge's start.
    assert.equal(solidJoinCrossing([[0, 0], [2, 0], [1, 1], [0, 0]], false), null);
  });

  test("tests only the pairs the filter admits", () => {
    assert.equal(solidJoinCrossing([[0, 0], [2, 2], [2, 0], [0, 2]], true, () => false), null);
  });

  test("rejects separated bounds before checking the chart of each edge", () => {
    const pairs: [number, number][] = [];
    const crossing: [number, number] | null = solidJoinCrossing(
      [[0, 0], [0, 2], [2, 2], [2, 1], [-1, 1]],
      false,
      (i: number, j: number): boolean => {
        pairs.push([i, j]);
        return true;
      },
    );
    assert.deepEqual(crossing, [0, 3]);
    assert.deepEqual(pairs, [[0, 3]]);
  });
});
