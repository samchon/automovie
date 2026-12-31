import type { AutoMovieArchetypeGarmentDraft } from "../../../primitives/garment/AutoMovieArchetypeGarmentDraft";
import type { AutoMovieArchetypeGarmentBlock } from "../../../templates/mechanisms/AutoMovieArchetypeGarmentBlock";
import { trapezoidBlock } from "./trapezoidBlock";

/** Draft a hood block from its head or neck measure and ease. */
export function declareHoodBlock(
  input: AutoMovieArchetypeGarmentBlock.IHoodInput,
): AutoMovieArchetypeGarmentDraft.IPart {
  return trapezoidBlock(input);
}
