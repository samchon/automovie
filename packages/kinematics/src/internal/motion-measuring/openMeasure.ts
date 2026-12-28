import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { StagedFinding } from "../staged-answers/StagedFinding";
import type { IMeasureOpen } from "./IMeasureOpen";

/**
 * Why a measure has no value, from the refusal of a service that it asked.
 *
 * A service that cannot answer such a request is named itself, and no part of the span
 * has an answer then. Any other reason may hold for a part of it alone. All typed
 * errors and warnings from the service are preserved alongside the summary string.
 */
export function openMeasure(
  refusal: Pick<Extract<IAutoMovieStagingResult<unknown>, { readonly success: false }>, "errors" | "warnings">,
): IMeasureOpen {
  const findings: readonly StagedFinding[] = [
    ...refusal.errors,
    ...(refusal.warnings ?? []),
  ];
  const [first] = refusal.errors;
  if (first === undefined)
    return {
      type: "open",
      missing: "an answer",
      halve: false,
      ...(findings.length > 0 && { findings }),
    };
  return first.kind === "unsupported"
    ? { type: "open", missing: first.producer, halve: false, findings }
    : { type: "open", missing: first.reason, halve: true, findings };
}
