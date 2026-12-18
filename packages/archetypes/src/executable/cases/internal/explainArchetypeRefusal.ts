import type { IAutoMovieArchetypeError } from "@automovie/interface";

import type { AutoMovieArchetype } from "../../../core/AutoMovieArchetype";

/** Every reason of a refused admission, in the order the findings came. */
export function explainArchetypeRefusal(
  refused: AutoMovieArchetype.IAdmission<AutoMovieArchetype>,
): string {
  return refused.success
    ? "it was not refused"
    : (refused.errors ?? [])
        .map((error: IAutoMovieArchetypeError): string => error.reason)
        .join("; ");
}
