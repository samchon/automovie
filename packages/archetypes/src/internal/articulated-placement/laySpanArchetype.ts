import type {
  IAutoMovieAffordance,
  IAutoMovieModelPart,
} from "@automovie/interface";

import { AutoMovieArchetypeSpan } from "../../core/AutoMovieArchetypeSpan";
import { prepareResolveArchetypeSpanParts } from "./prepareResolveArchetypeSpanParts";
import { stateSpanArchetype } from "./stateSpanArchetype";

/** The parts with every span laid straight between its ends in a pose. */
export function laySpanArchetype(
  archetype: string,
  spans: readonly AutoMovieArchetypeSpan.ISpan[],
  parts: IAutoMovieModelPart[],
  affordances: readonly IAutoMovieAffordance[],
): IAutoMovieModelPart[] {
  if (spans.length === 0) return parts;
  return resolve(archetype, spans, parts, affordances).parts;
}

/**
   * Endpoint semantics stay with this namespace while graph/geometry work has
   * one shared owner.
   */
function resolve(
  archetype: string,
  spans: readonly AutoMovieArchetypeSpan.ISpan[],
  parts: IAutoMovieModelPart[],
  affordances: readonly IAutoMovieAffordance[],
): ReturnType<ReturnType<typeof prepareResolveArchetypeSpanParts>> {
  return prepareResolveArchetypeSpanParts(
    archetype,
    spans,
    parts,
  )(
    parts,
    (span: AutoMovieArchetypeSpan.ISpan, current: readonly IAutoMovieModelPart[]): AutoMovieArchetypeSpan.IState =>
      stateSpanArchetype(archetype, span, current, affordances),
  );
}
