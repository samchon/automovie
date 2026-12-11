import type {
  IAutoMovieAffordance,
  IAutoMovieModelPart,
} from "@automovie/interface";

import { createArchetypeError } from "../seeded-parameters/createArchetypeError";
import { AutoMovieArchetypeSpan } from "../../core/AutoMovieArchetypeSpan";
import { readArchetypeOperation } from "../seeded-parameters/readArchetypeOperation";

/** Resolve an authored span against the model's current parts and affordances. */
export function resolveModelSpanState(archetype: string, label: string, spans: readonly AutoMovieArchetypeSpan.ISpan[], parts: readonly IAutoMovieModelPart[], affordances: readonly IAutoMovieAffordance[], id: string): AutoMovieArchetypeSpan.IState {
  const found: AutoMovieArchetypeSpan.ISpan | undefined =
    spans.find((s: AutoMovieArchetypeSpan.ISpan): boolean => s.id === id);
  if (found === undefined)
    throw createArchetypeError({
      kind: "parameter",
      archetype: archetype,
      axis: "span",
      value: id,
      feasible: {
        kind: "alternatives",
        values: spans.map(
          (s: AutoMovieArchetypeSpan.ISpan): string => s.id,
        ),
      },
      reason: `${label} has no span "${id}"`,
      fix: "name one of the spans this archetype declares",
    });
  return readArchetypeOperation(AutoMovieArchetypeSpan.state(archetype, found, parts, affordances));
}
