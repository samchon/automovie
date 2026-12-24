import type {
  IAutoMovieCompilerFinding,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IFindings } from "./IFindings";
import { causedFinding } from "./causedFinding";

/**
 * Take the value of another service, and tell each of its findings as the cause of a film finding.
 *
 * @param at The path of what the service was asked for, and the value that stands there.
 */
export function gatherCauses<Value>(
  found: IFindings,
  producer: string,
  at: { readonly segments: readonly (string | number)[]; readonly value: unknown },
  result: IAutoMovieResult<Value, IAutoMovieCompilerFinding, Value | null>,
): Value | null {
  for (
    const cause of
    [...(result.success ? [] : result.errors), ...(result.warnings ?? [])]
  )
    (cause.severity === "warning" ? found.warnings : found.errors).push(
      causedFinding(producer, cause.kind === "stale" ? "stale" : "service", at.segments, at.value, cause));
  return result.value;
}
