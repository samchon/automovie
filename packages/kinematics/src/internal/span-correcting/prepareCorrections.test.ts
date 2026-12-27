import type { IAutoMovieResolvedPieces } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { ISpanWork } from "./ISpanWork";
import { prepareCorrections } from "./prepareCorrections";

const correction = (body: number, start: number): IAutoMovieResolvedPieces =>
  ({ body, interval: { start, end: start + 1 }, holder: -1, place: null, attitude: null, coordinates: [], still: new Float64Array() });
const workOf = (corrections: readonly IAutoMovieResolvedPieces[]): ISpanWork => ({
  span: {
    interval: { start: 0, end: 1 }, violated: { start: 0, end: 1 }, violations: new Int32Array(0), statements: new Int32Array(0),
    worst: 0, seconds: Float64Array.of(0, 1), unknowns: [],
  },
  between: [], knots: [], corrections, swings: [], findings: [], halved: [], under: null,
});
const reads = (...bodies: readonly number[]) => () => ({ bodies: new Set(bodies), end: 2 });

test("a span gets what all others lay on the bodies that it reads, in their order and as they stand by then", (): void => {
  const [first, second, late, third] = [correction(1, 0), correction(0, 0), correction(1, 3), correction(1, 1)];
  const { put, beside } = prepareCorrections([workOf([first, second]), workOf([]), workOf([late, third])]);
  // The bodies are read in another order than the works stand.
  assert.deepEqual(beside(1, [], reads(1, 0)), [first, second, third]);
  assert.deepEqual(beside(1, [3], reads(1)), [first, late, third]);
  assert.deepEqual(beside(0, [], reads(0, 1)), [third], "its own are none of the others");
  const again: IAutoMovieResolvedPieces = correction(0, 0);
  put(0, [again]);
  assert.deepEqual(beside(1, [], reads(1)), [third], "what was solved again counts as it is now");
  assert.deepEqual(beside(1, [], reads(0)), [again]);
  put(2, []);
  assert.deepEqual(beside(0, [], () => assert.fail("without another correction nothing is read")), []);
});

test("spans on bodies of their own never look at each other's corrections", (): void => {
  const looks: number[] = [];
  const works: readonly ISpanWork[] = Array.from({ length: 6 }, (_, body) => {
    const piece: IAutoMovieResolvedPieces = correction(body, 0);
    return workOf([{ ...piece, get interval() { looks.push(body); return piece.interval; } }]);
  });
  const { beside } = prepareCorrections(works);
  for (const body of works.keys()) assert.deepEqual(beside(body, [], reads(body)), []);
  assert.deepEqual(looks, []);
});
