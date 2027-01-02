import type { IAutoMovieError, IAutoMovieResult } from "@automovie/interface";
import assert from "node:assert/strict";

import { explainArchetypeFaults } from "./explainArchetypeFaults";
import { requireDrawnFaults } from "./requireDrawnFaults";

/**
 * Require that a model is drawn and names what is wrong with the sizes and
 * choices its author states.
 *
 * A wrong size is drawn all the same, so the parts, masses and places that follow
 * from it are named beside it. A test that lists what the author has to correct
 * reads the findings of this function.
 *
 * @param label What the result was asked with, where a test asks several.
 * @returns The findings at the draw, at least one.
 */
export function requireStatedFaults<
  Finding extends IAutoMovieError & {
    readonly segments: readonly (string | number)[];
  },
>(
  result: IAutoMovieResult<unknown, Finding, unknown>,
  label: string = "the result",
): readonly Finding[] {
  const faults = requireDrawnFaults(result, label).filter(
    ({ segments }) => segments.includes("draw") || segments.includes("bindings"),
  );
  assert.ok(
    faults.length > 0,
    `${label}: no fault is at the draw: ${explainArchetypeFaults(result)}`,
  );
  return faults;
}
