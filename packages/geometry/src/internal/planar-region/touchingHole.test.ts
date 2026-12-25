import assert from "node:assert/strict";
import { ulps } from "@automovie/config";
import { describe, test } from "vitest";
import type { IAutoMovieVector2 } from "@automovie/interface";

import { triangulateRegion } from "./triangulateRegion";

const p = (x: number, y: number): IAutoMovieVector2 => ({ x, y });
const square: IAutoMovieVector2[] = [p(0, 0), p(8, 0), p(8, 8), p(0, 8)];

/** Area of the triangles, each of which must face up. */
function filled(outer: IAutoMovieVector2[], holes: IAutoMovieVector2[][]): number {
  const cut = triangulateRegion(outer, holes, "plate");
  assert.ok(cut.success, cut.success ? "" : cut.errors[0]!.reason);
  const { points, triangles, sourceIndices, area } = cut.value;
  // A corner that was put into a side is a corner of the input all the same.
  const input: IAutoMovieVector2[] = [outer, ...holes].flat();
  assert.deepEqual(sourceIndices.map((index: number) => input[index]), points);
  let sum: number = 0;
  for (let at: number = 0; at < triangles.length; at += 3) {
    const [a, b, c] = [0, 1, 2].map((k: number): IAutoMovieVector2 => points[triangles[at + k]!]!) as [IAutoMovieVector2, IAutoMovieVector2, IAutoMovieVector2];
    const doubled: number = (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
    assert.ok(doubled > 0);
    sum += doubled / 2;
  }
  assert.ok(Math.abs(sum - area) <= ulps(area, triangles.length, "double"));
  return sum;
}

describe("a hole that touches", () => {
  test("a side, a corner or another hole in one point is cut out", () => {
    // A corner of the hole on a side of the plate; the hole has 2 square metres.
    const inside: IAutoMovieVector2[] = [p(0, 4), p(2, 3), p(2, 5)];
    assert.equal(filled(square, [inside]), 62);
    assert.equal(filled([...square].reverse(), [[...inside].reverse()]), 62);
    // A corner of the plate, which reaches inwards, on a side of the hole.
    const notched: IAutoMovieVector2[] = [p(0, 0), p(8, 0), p(8, 8), p(4, 6), p(0, 8)];
    assert.equal(filled(notched, [[p(2, 6), p(2, 2), p(6, 2), p(6, 6)]]), 56 - 16);
    // Two corners in one place.
    assert.equal(filled(square, [[p(0, 0), p(4, 1), p(1, 4)]]), 64 - 7.5);
    // A hole hanging on a hole that hangs on the plate.
    assert.equal(filled(square, [[p(2, 4), p(4, 3), p(4, 5)], [p(0, 4), p(2, 4), p(1, 5)]]), 64 - 2 - 1);
  });

  test("twice, along a side or from outside is refused", () => {
    for (const hole of [
      [p(0, 4), p(4, 3), p(8, 4), p(4, 5)],
      [p(0, 2), p(2, 3), p(0, 4)],
      [p(0, 4), p(-2, 3), p(-2, 5)],
      [p(-1, 4), p(2, 3), p(2, 5)],
    ]) {
      const cut = triangulateRegion(square, [hole], "plate");
      assert.ok(!cut.success);
      assert.match(cut.errors[0]!.reason, /touch or cross/u);
    }
    // Two holes that touch each other twice enclose a piece of the plate.
    const cut = triangulateRegion(square, [
      [p(2, 2), p(4, 1), p(6, 2), p(4, 1.5)],
      [p(2, 2), p(4, 3), p(6, 2), p(4, 4)],
    ], "plate");
    assert.ok(!cut.success);
  });
});
