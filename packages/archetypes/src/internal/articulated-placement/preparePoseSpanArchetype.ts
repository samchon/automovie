import type {
  IAutoMovieAffordance,
  IAutoMovieModelPart,
} from "@automovie/interface";

import type { AutoMovieArchetypeSpan } from "../../core/AutoMovieArchetypeSpan";
import { poseArchetypeSpanGrips } from "./poseArchetypeSpanGrips";
import { prepareResolveArchetypeSpanParts } from "./prepareResolveArchetypeSpanParts";
import { stateSpanArchetype } from "./stateSpanArchetype";

/** Prepare the fixed line attachment order for the same model's poses. */
export function preparePoseSpanArchetype(
  archetype: string,
  spans: readonly AutoMovieArchetypeSpan.ISpan[],
  rest: readonly IAutoMovieModelPart[],
): (parts: IAutoMovieModelPart[], affordances: IAutoMovieAffordance[]) => AutoMovieArchetypeSpan.IPose {
  if (spans.length === 0) return (parts, affordances) => ({ parts, affordances });
  try {
    const resolve = prepareResolveArchetypeSpanParts(archetype, spans, rest);
    return (parts, affordances) => {
      const resolved = resolve(parts, (span, current) =>
        stateSpanArchetype(archetype, span, current, affordances),
      );
      return {
        parts: resolved.parts,
        affordances: poseArchetypeSpanGrips(
          archetype,
          spans,
          resolved.states,
          affordances,
        ),
      };
    };
  } catch (error) {
    // An invalid declaration still refuses after the articulation was read.
    return () => {
      throw error;
    };
  }
}
