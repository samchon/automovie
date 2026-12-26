import type { IAutoMovieResolvedPieces } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { relevantCorrections } from "./relevantCorrections";

test("only what moves a body that is read, and begins before the last second that is read, counts", (): void => {
  const correction = (body: number, start: number, end: number): IAutoMovieResolvedPieces =>
    ({ body, interval: { start, end }, holder: -1, place: null, attitude: null, coordinates: [], still: new Float64Array() });
  const [own, other, atEnd, later] = [correction(0, 0, 1), correction(1, 0, 1), correction(0, 2, 3), correction(0, 2.5, 3)];
  const reachOf = () => ({ bodies: new Set([0]), end: 2 });
  assert.deepEqual(relevantCorrections([own, other, atEnd, later], [], reachOf), [own, atEnd]);
  assert.deepEqual(relevantCorrections([own, other, atEnd, later], [2.5], reachOf), [own, atEnd, later]);
  assert.deepEqual(relevantCorrections([], [], () => assert.fail("without a correction nothing is read")), []);
});
