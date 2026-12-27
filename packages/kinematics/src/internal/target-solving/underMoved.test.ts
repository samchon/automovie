import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { IAutoMovieResolvedPieces } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { lineCurve } from "../curve-writing/lineCurve";
import { findPieces } from "../pose-joining/findPieces";
import { underMoved } from "./underMoved";

test("the same moved root keeps both sides of a finished joint and its still neighbour", () => {
  const root: IAutoMovieResolvedPieces = {
    interval: { start: 0, end: 1 }, body: 0, holder: 3,
    place: lineCurve("place", 0, 1, [0, 0, 0], [0, 1, 0]), attitude: null,
    coordinates: [null, null], still: new Float64Array(2),
  };
  const pieces = [0, 0.5].map((start, i) => ({
    ...root, holder: -1, place: null, interval: { start, end: start + 0.5 },
    coordinates: [lineCurve("scalar", start, start + 0.5, [30 * i], [30 * (1 - i)]), null],
    still: Float64Array.of(0, i + 1),
  }));
  assert.equal(underMoved(pieces, [root], new Set()), pieces);
  for (const moved of [[root], [0, 0.25].map((start) => ({
    ...root, interval: { start, end: start === 0 ? 0.25 : 1 },
  }))]) {
    const over = underMoved(pieces, moved, new Set([0]));
    for (const side of ["left", "right"] as const) {
      const own = findPieces(over, 0, 0.5, side)!;
      assert.equal(own.place, root.place);
      assert.equal(own.holder, 3);
      assert.equal(own.still[1], side === "left" ? 1 : 2);
      const value = new Float64Array(1);
      const rate = new Float64Array(1);
      AutoMovieGeometryCubicPieceOperations.readStagedCurve(own.coordinates[0]!, 0.5, side, value, rate);
      assert.deepEqual([value[0], rate[0]], [30, side === "left" ? 60 : -60]);
    }
  }
});
