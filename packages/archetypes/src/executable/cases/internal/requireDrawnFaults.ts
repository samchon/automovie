import type { IAutoMovieError, IAutoMovieResult } from "@automovie/interface";
import assert from "node:assert/strict";

import { explainArchetypeFaults } from "./explainArchetypeFaults";
import { listArchetypeFaults } from "./listArchetypeFaults";

/**
 * Require that a result is given in spite of what is wrong with it, and that it
 * says so: neither nothing nor silence.
 *
 * @param label What the result was asked with, where a test asks several.
 * @returns The findings, at least one.
 */
export function requireDrawnFaults<Finding extends IAutoMovieError>(
  result: IAutoMovieResult<unknown, Finding, unknown>,
  label: string = "the result",
): readonly Finding[] {
  assert.ok(
    result.value !== null,
    `${label}: nothing is drawn: ${explainArchetypeFaults(result)}`,
  );
  const faults = listArchetypeFaults(result);
  assert.ok(faults.length > 0, `${label}: no fault is named`);
  return faults;
}
