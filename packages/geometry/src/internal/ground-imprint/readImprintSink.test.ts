import assert from "node:assert/strict";
import { test } from "vitest";

import { readImprintSink } from "./readImprintSink";

test("reads the sink of a body between the seconds at which it was pressed", () => {
  const sunk = readImprintSink([[1, 0.25], [2, 0.75]], 4);
  assert.deepEqual([0.5, 1, 1.5, 2, 3.5, 4].map(sunk), [0, 0.25, 0.5, 0.75, 0.75, 0]);
  assert.equal(readImprintSink([], 4)(1), 0);
});
