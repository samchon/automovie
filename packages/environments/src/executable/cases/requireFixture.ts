import type { IAutoMovieError, IAutoMovieResult } from "@automovie/interface";
import assert from "node:assert/strict";

/** Require successful compilation and include all findings in a failed assertion. */
export function requireFixture<T, E extends IAutoMovieError, F>(result: IAutoMovieResult<T, E, F>): T {
  assert.ok(result.success, JSON.stringify(result.success ? [] : result.errors));
  return result.value;
}
