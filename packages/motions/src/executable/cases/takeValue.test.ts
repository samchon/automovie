import type { IAutoMovieError, IAutoMovieResult } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { here } from "../../internal/test/here";
import { analyticHuman } from "../../internal/test/motions/analyticHuman";
import { motionSession } from "../../internal/test/motions/humanPerformance";
import { takeValue } from "./takeValue";

type Answer = IAutoMovieResult<number, IAutoMovieError, number | null>;

test("a value that stands beside errors is used, and the errors are handed on", () => {
  // A body without observations is a real answer with errors, whose errors serve here beside a value.
  const refused = motionSession().model.product(analyticHuman({ id: "bare", location: here(), observations: [] }), { type: "measure" });
  assert.ok(!refused.success && refused.errors.length > 0);
  const { errors } = refused;

  const found: IAutoMovieError[] = [];
  const beside: Answer = { success: false, value: 3, errors };
  assert.equal(takeValue(beside, found), 3);
  assert.deepEqual(found, errors);

  const clean: Answer = { success: true, value: 4 };
  assert.equal(takeValue(clean, found), 4);
  assert.deepEqual(found, errors);

  const none: Answer = { success: false, value: null, errors };
  assert.throws(() => takeValue(none, found), (error) => error instanceof AggregateError && error.errors.length === errors.length);
});
