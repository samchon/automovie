import assert from "node:assert/strict";
import { test } from "vitest";

import { refineLoftParts } from "./refineLoftParts";

const refine = (bounds: readonly number[], limit: number): { stations: number[]; phases: number[] } =>
  refineLoftParts({ stations: [9, 1, 1], phases: [1, 1] }, Float64Array.from(bounds), 1, limit);

test("each cell gets the fewest parts that keep its bound, in the direction that misses", () => {
  const still: number[] = [0, 0, 0, 0, 0];
  // A cell of one part misses an eighth of a second derivative, which falls with the square of the parts.
  assert.deepEqual(refine([800, 0, 0, 0, 0, ...still, ...still, ...still], 1), { stations: [9, 10, 1], phases: [1, 1] });
  assert.deepEqual(refine([...still, 0, 0, 128, 0, 0, ...still, ...still], 1), { stations: [9, 1, 1], phases: [1, 4] });
  // A corner misses by the first power.
  assert.deepEqual(refine([...still, ...still, 0, 0, 0, 5, 0, ...still], 1), { stations: [9, 1, 5], phases: [1, 1] });
  // The twist counts twice and falls with either.
  const { stations, phases } = refine([0, 64, 0, 0, 0, ...still, ...still, ...still], 1);
  assert.ok(2 * 64 / (8 * stations[1]! * phases[0]!) <= 1);
  assert.ok(stations[1]! * phases[0]! <= 20);
});

test("a cell at the limit stays, one above it does not, and no limit or none that can be kept changes nothing", () => {
  const still: { stations: number[]; phases: number[] } = { stations: [9, 1, 1], phases: [1, 1] };
  const cell = (bend: number): number[] => [bend, 0, 0, 0, 0, ...new Array<number>(15).fill(0)];
  assert.deepEqual(refine(cell(7.999), 1), still);
  assert.deepEqual(refine(cell(8), 1), still);
  assert.deepEqual(refine(cell(8.001), 1), { stations: [9, 2, 1], phases: [1, 1] });
  assert.deepEqual(refine(cell(8), Infinity), still);
  assert.deepEqual(refine(cell(8), 0), still);
  assert.deepEqual(refine(cell(Infinity), 1), still);
});
