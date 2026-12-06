import type { IAutoMovieViolationAppendSink } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { validateSoftInteger } from "./validateSoftInteger";

function sink(): { out: IAutoMovieViolationAppendSink; pushed: unknown[][] } {
  const pushed: unknown[][] = [];
  return { out: { push: (...args): void => void pushed.push(args) }, pushed };
}

test("admits every integer of the closed interval, both ends included", () => {
  const { out, pushed } = sink();
  for (const value of [1, 3, 5])
    validateSoftInteger(out, "$input.count", "count", value, 1, 5);
  assert.deepEqual(pushed, []);
});

test("refuses a fraction and either side of the interval as a type", () => {
  for (const value of [0, 6, 2.5, -0.5]) {
    const { out, pushed } = sink();
    validateSoftInteger(out, "$input.count", "count", value, 1, 5);
    assert.deepEqual(pushed, [
      ["type", "$input.count", "count must be an integer within [1, 5]", value],
    ]);
  }
});

test("refuses an integer beyond the safe integers under an open bound", () => {
  const { out, pushed } = sink();
  validateSoftInteger(out, "$input.rows", "rows", 2 ** 53, 1, Infinity);
  validateSoftInteger(out, "$input.rows", "rows", 2 ** 53 - 1, 1, Infinity);
  assert.deepEqual(pushed, [
    [
      "type",
      "$input.rows",
      "rows must be an integer within [1, Infinity]",
      2 ** 53,
    ],
  ]);
});

test("refuses NaN, which no comparison admits", () => {
  const { out, pushed } = sink();
  validateSoftInteger(out, "$input.count", "count", NaN, 1, 5);
  assert.equal(pushed.length, 1);
  assert.ok(Number.isNaN(pushed[0]![3]));
});
