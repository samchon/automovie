import type { AutoMovieArchetypeGarmentDraft } from "../../../primitives/garment/AutoMovieArchetypeGarmentDraft";
import type { AutoMovieArchetypeGarmentBlock } from "../../../templates/mechanisms/AutoMovieArchetypeGarmentBlock";
import { trapezoidBlock } from "./trapezoidBlock";

/** Draft a sleeve block from its arm measure and ease. */
export function declareSleeveBlock(
  input: AutoMovieArchetypeGarmentBlock.ISleeveInput,
): AutoMovieArchetypeGarmentDraft.IPart {
  return trapezoidBlock(input);
}
