import type { IAutoMovieResolvedPieces, IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { findPieceChanges } from "./findPieceChanges";
import { groupPieces } from "./groupPieces";
import { isMovedOtherwise } from "./isMovedOtherwise";

/** One hinge over four seconds that stands at `still` or follows a curve with one piece for each second. */
const hinge = (still: number, ...pieces: readonly (readonly [number, number, number, number])[]): IAutoMovieResolvedPieces => {
  const curve: IAutoMovieStagedCurve | null = pieces.length === 0
    ? null
    : { kind: "scalar", width: 1, times: Float64Array.of(0, 1, 2, 3, 4), coefficients: Float64Array.from(pieces.flat()) };
  return { body: 0, interval: { start: 0, end: 4 }, holder: -1, place: null, attitude: null, coordinates: [curve], still: Float64Array.of(still) };
};

test("a joint that stood and moves for a while has changed in that while alone", (): void => {
  const rests = [5, 0, 0, 0] as const;
  const stood: IAutoMovieResolvedPieces = hinge(5);
  const moved: IAutoMovieResolvedPieces = hinge(5, rests, [5, 0, 3, -2], [6, 0, -3, 2], rests);
  for (const [before, after] of [[stood, moved], [moved, stood]] as const) {
    const changes = findPieceChanges([before], [after]);
    assert.deepEqual(changes.get(0), [{ interval: { start: 1, end: 3 }, root: false }]);
    // The second at the border has a new acceleration behind it, and nothing before it.
    const asks = (start: number, end: number, inside: boolean): boolean =>
      isMovedOtherwise({} as never, changes, groupPieces([after]), { body: 0, interval: { start, end }, root: false, inside });
    assert.deepEqual([asks(0, 1, false), asks(0, 1, true), asks(0, 1.5, true), asks(3, 4, true)], [true, false, true, false]);
  }
  // Another value, or a curve in place of an equal value, is written otherwise all along.
  for (const after of [hinge(5, rests, rests, rests, rests), hinge(6), hinge(6, rests, rests, rests, rests)])
    assert.deepEqual(findPieceChanges([stood], [after]).get(0), [{ interval: { start: 0, end: 4 }, root: false }]);
});
