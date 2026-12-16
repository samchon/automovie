import assert from "node:assert/strict";
import { test } from "vitest";

import { humanTraceFailures } from "./humanTraceFailures";

test("nested join and cleanup failures preserve the frozen abort reason", () => {
  const abort: Error = Object.freeze(new Error("cancel"));
  const join: Error = new Error("join");
  const cleanup: Error = new Error("cleanup");
  const error: AggregateError = new AggregateError([
    new AggregateError([abort, join]), cleanup,
  ]);
  const failures: unknown[] = humanTraceFailures(error);
  assert.equal(failures[0], abort);
  assert.deepEqual(failures, [abort, join, cleanup]);
});

test("a primary cycle cannot promote a secondary abort to primary", () => {
  const error: AggregateError = new AggregateError([]);
  const abort: Error = new Error("cancel");
  error.errors.push(error, abort);
  assert.deepEqual(humanTraceFailures(error), [error, abort]);
});
