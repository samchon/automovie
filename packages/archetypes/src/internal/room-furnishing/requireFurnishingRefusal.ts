import assert from "node:assert/strict";
import type { IAutoMovieArchetypeError, IAutoMovieEnvironmentModule } from "@automovie/interface";

import { isArchetypeError } from "../seeded-parameters/isArchetypeError";

/** Read the sole authored failure of an unfurnished fixture. */
export function requireFurnishingRefusal(
  result: IAutoMovieEnvironmentModule.IResult,
): IAutoMovieArchetypeError {
  assert.ok(!result.success);
  assert.equal(result.value, null);
  assert.equal(result.errors.length, 1);
  const finding = result.errors[0];
  assert.ok(isArchetypeError(finding));
  return finding;
}
