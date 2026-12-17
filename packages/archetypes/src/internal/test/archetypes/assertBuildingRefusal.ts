import type { IAutoMovieError, IAutoMovieResult } from "@automovie/interface";
import assert from "node:assert/strict";

/** Assert that the building fixture was refused for the expected reason. */
export function assertBuildingRefusal<Value>(
  result: IAutoMovieResult<Value, IAutoMovieError, null>,
  reason: RegExp,
): void {
  assert.ok(!result.success);
  assert.equal(result.value, null);
  assert.match(result.errors[0]!.reason, reason);
}
