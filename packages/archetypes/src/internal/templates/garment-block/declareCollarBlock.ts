import type { AutoMovieArchetypeGarmentDraft } from "../../../primitives/garment/AutoMovieArchetypeGarmentDraft";
import type { AutoMovieArchetypeGarmentBlock } from "../../../templates/mechanisms/AutoMovieArchetypeGarmentBlock";
import { stripBlock } from "./stripBlock";

/** Draft a collar band strip from its neck measure and ease. */
export function declareCollarBlock(
  input: AutoMovieArchetypeGarmentBlock.ICollarInput,
): AutoMovieArchetypeGarmentDraft.IPart {
  return stripBlock(input);
}
