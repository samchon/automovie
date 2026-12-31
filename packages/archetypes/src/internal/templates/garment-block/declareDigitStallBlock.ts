import type { AutoMovieArchetypeGarmentDraft } from "../../../primitives/garment/AutoMovieArchetypeGarmentDraft";
import type { AutoMovieArchetypeGarmentBlock } from "../../../templates/mechanisms/AutoMovieArchetypeGarmentBlock";
import { stripBlock } from "./stripBlock";

/** Draft a digit stall strip from its digit measure and ease. */
export function declareDigitStallBlock(
  input: AutoMovieArchetypeGarmentBlock.IDigitStallInput,
): AutoMovieArchetypeGarmentDraft.IPart {
  return stripBlock(input);
}
