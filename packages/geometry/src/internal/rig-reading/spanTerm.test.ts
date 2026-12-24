import type { IAutoMovieResolvedRig } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { spanRows } from "./spanRows";
import { spanTerm } from "./spanTerm";

/** One step of a belt: it stays for half a round and goes 2 on in the other half. */
const belt = (repeats: boolean): IAutoMovieResolvedRig.IRows => ({ rows: Float64Array.of(0, 5, 180, 5, 360, 7), repeats });

test("a table that repeats gains once for each round, and any other one stays between its rows", (): void => {
  assert.deepEqual(spanRows(belt(false), { least: -720, most: 720 }), { least: 5, most: 7 });
  assert.deepEqual(spanRows(belt(true), { least: 0, most: 359 }), { least: 5, most: 7 });
  assert.deepEqual(spanRows(belt(true), { least: -720, most: 720 }), { least: 1, most: 11 });
  assert.deepEqual(spanRows(belt(true), { least: -Infinity, most: Infinity }), { least: -Infinity, most: Infinity });
  // A cam comes back to where it began, so no number of rounds takes it further.
  assert.deepEqual(spanRows({ rows: Float64Array.of(0, 1, 90, 4, 360, 1), repeats: true }, { least: -Infinity, most: Infinity }), { least: 1, most: 4 });
});

test("a term is its factor times both of its values, whichever way they point", (): void => {
  const span = { least: -2, most: 3 };
  assert.deepEqual(spanTerm(2, span, null, undefined), { least: -4, most: 6 });
  assert.deepEqual(spanTerm(-2, span, null, undefined), { least: -6, most: 4 });
  assert.deepEqual(spanTerm(1, span, null, { least: -5, most: 1 }), { least: -15, most: 10 });
  assert.deepEqual(spanTerm(3, span, belt(false), { least: 1, most: 1 }), { least: 15, most: 21 });
  assert.deepEqual(spanTerm(1, { least: 0, most: Infinity }, null, { least: 0, most: 1 }), { least: 0, most: Infinity });
});
