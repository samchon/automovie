import type { IAutoMovieBodyContact } from "@automovie/interface";

import type { ModelIssues } from "./ModelIssues";

/**
 * How a model ends a flight. A fracture energy that cannot break it is told and left out,
 * so that the model stays whole.
 *
 * @param breaks Whether the model declares the fragments that it breaks into.
 * @param path Where the outcome stands in the declaration.
 * @param fragments Where the fragments would stand.
 */
export function modelOutcome(
  outcome: IAutoMovieBodyContact | undefined,
  breaks: boolean,
  path: readonly (string | number)[],
  fragments: readonly (string | number)[],
  issues: ModelIssues,
): IAutoMovieBodyContact | null {
  if (outcome?.fracture === undefined) return outcome ?? null;
  const from: number = issues.errors.length;
  if (outcome.fracture <= 0)
    issues.tell("model.assembly", "range", [...path, "fracture"], "Expected a positive fracture energy.",
      outcome.fracture);
  if (!breaks)
    issues.tell("model.assembly", "reference", fragments, "A fracture energy needs declared fragments.");
  if (issues.errors.length === from) return outcome;
  const { fracture: _fracture, ...rest } = outcome;
  return rest;
}
