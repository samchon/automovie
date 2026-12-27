import type {
  IAutoMovieResult,
  IAutoMovieSemanticMaskCapacityError,
} from "@automovie/interface";

import { SEMANTIC_MASK_COLORS } from "./SEMANTIC_MASK_COLORS";

/** Admit one color for each entity and each member of a set before allocating any. */
export function admitSemanticMaskCapacity(
  required: number,
): IAutoMovieResult<null, IAutoMovieSemanticMaskCapacityError> {
  const limit: number = SEMANTIC_MASK_COLORS;
  if (required <= limit) return { success: true, value: null };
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
        fix: "Derive separate masks for smaller render subjects, such as the units of a building.",
      },
    ],
  };
}
