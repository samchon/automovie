import type {
  IAutoMovieResult,
  IAutoMovieSemanticMaskCapacityError,
} from "@automovie/interface";

import { AutoMovieCoreSemanticMaskMaxEntries } from "../../render/AutoMovieCoreSemanticMaskMaxEntries";

/** Admit the required entity claims before allocating colors and slots. */
export function admitSemanticMaskCapacity(
  required: number,
): IAutoMovieResult<null, IAutoMovieSemanticMaskCapacityError> {
  const limit: number = AutoMovieCoreSemanticMaskMaxEntries;
  if (!(required > limit)) return { success: true, value: null };
  return {
    success: false,
    value: null,
    errors: [
      {
        domain: "semantic-mask",
        kind: "capacity",
        severity: "error",
        path: "$input.entities",
        value: required,
        required,
        limit,
        expected: `At most ${limit} required semantic mask entries.`,
        reason: `The semantic mask needs ${required} entries, above its maximum of ${limit}.`,
        fix: "Derive separate masks for smaller render subjects, such as building units.",
      },
    ],
  };
}
