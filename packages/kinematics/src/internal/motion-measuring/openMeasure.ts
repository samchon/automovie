import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { IMeasureOpen } from "./IMeasureOpen";

/**
 * Why a measure has no value, from the refusal of a service that it asked.
 *
 * A service that cannot answer such a request is named itself, and no part of the span
 * has an answer then. Any other reason may hold for a part of it alone.
 */
export function openMeasure(
  refusal: Pick<Extract<IAutoMovieStagingResult<unknown>, { readonly success: false }>, "errors">,
): IMeasureOpen {
  const [first] = refusal.errors;
  if (first === undefined)
    return { type: "open", missing: "an answer", halve: false };
  return first.kind === "unsupported"
    ? { type: "open", missing: first.producer, halve: false }
    : { type: "open", missing: first.reason, halve: true };
}
