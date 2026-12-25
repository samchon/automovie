import type { IAutoMovieResolvedRig, IAutoMovieRigRange } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { boundSum } from "./boundSum";

/** One step of a belt: it stays for half a round and goes 2 on in the other half. */
const belt = (repeats: boolean): IAutoMovieResolvedRig.IRows => ({ rows: Float64Array.of(0, 5, 180, 5, 360, 7), repeats });

/** Bound one term: its factor, its range, its table, and the range of the coordinate that multiplies it. */
const bound = (
  factor: number,
  of: IAutoMovieRigRange,
  table: IAutoMovieResolvedRig.IRows | null = null,
  times?: IAutoMovieRigRange,
): readonly [least: number, most: number] => {
  const { least, most } = boundSum(
    { type: "sum", coordinates: Int32Array.of(0), factors: Float64Array.of(factor), tables: [table], times: Int32Array.of(times ? 1 : -1), least: 0, most: 0 },
    (one) => (one === 0 ? of : times!),
  );
  return [least, most];
};

test("a table that repeats gains once for each round, and any other one stays between its rows", (): void => {
  const [wide, endless] = [{ least: -720, most: 720 }, { least: -Infinity, most: Infinity }];
  assert.deepEqual(bound(1, wide, belt(false)), [5, 7]);
  assert.deepEqual(bound(1, endless, belt(false)), [5, 7]);
  // Two rounds back it is 4 lower, and two rounds on 4 higher.
  assert.deepEqual(bound(1, wide, belt(true)), [1, 9]);
  assert.deepEqual(bound(1, endless, belt(true)), [-Infinity, Infinity]);
  const [least, most] = bound(1, { least: 0, most: 270 }, belt(true));
  assert.deepEqual([least, most], [5, 6]);
  // A cam comes back to where it began, so no number of rounds takes it further.
  assert.deepEqual(bound(1, endless, { rows: Float64Array.of(0, 1, 90, 4, 360, 1), repeats: true }), [1, 4]);
});

test("a term is its factor times both of its values, whichever way they point", (): void => {
  const span: IAutoMovieRigRange = { least: -2, most: 3 };
  assert.deepEqual(bound(2, span), [-4, 6]);
  assert.deepEqual(bound(-2, span), [-6, 4]);
  assert.deepEqual(bound(1, span, null, { least: -5, most: 1 }), [-15, 10]);
  assert.deepEqual(bound(1, { least: 0, most: Infinity }, null, { least: 0, most: 1 }), [0, Infinity]);
});
