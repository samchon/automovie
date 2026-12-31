import type { AutoMovieArchetypeGarmentDraft } from "../../../primitives/garment/AutoMovieArchetypeGarmentDraft";
import type { AutoMovieArchetypeGarmentBlock } from "../../../templates/mechanisms/AutoMovieArchetypeGarmentBlock";
import { trapezoidBlock } from "./trapezoidBlock";

/** Draft a trouser leg block from its leg measure and ease. */
export function declareTrouserLegBlock(
  input: AutoMovieArchetypeGarmentBlock.ITrouserLegInput,
): AutoMovieArchetypeGarmentDraft.IPart {
  return trapezoidBlock(input);
}
