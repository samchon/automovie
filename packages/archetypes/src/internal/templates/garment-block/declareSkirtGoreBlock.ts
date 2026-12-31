import type { AutoMovieArchetypeGarmentDraft } from "../../../primitives/garment/AutoMovieArchetypeGarmentDraft";
import type { AutoMovieArchetypeGarmentBlock } from "../../../templates/mechanisms/AutoMovieArchetypeGarmentBlock";
import { trapezoidBlock } from "./trapezoidBlock";

/** Draft a skirt gore block from its gore measure and ease. */
export function declareSkirtGoreBlock(
  input: AutoMovieArchetypeGarmentBlock.ISkirtGoreInput,
): AutoMovieArchetypeGarmentDraft.IPart {
  return trapezoidBlock(input);
}
