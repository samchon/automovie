import type { AutoMovieArchetypeSkirt } from "./AutoMovieArchetypeSkirt";
import type { AutoMovieArchetypeGarmentPiece } from "../../primitives/garment/AutoMovieArchetypeGarmentPiece";
import { declareSkirt } from "../../internal/templates/garments/AutoMovieArchetypeSkirt/garment-skirt/declareSkirt";

/** Shared declarations for skirt block composition. */
export namespace AutoMovieArchetypeSkirtBlock {
  /** Join each `waist.<quarter>` port to its upper counterpart with Garment.join. */
  export function block(input: AutoMovieArchetypeSkirt.IBlockDraft, options?: AutoMovieArchetypeSkirt.IBlockOptions): AutoMovieArchetypeGarmentPiece.IBlock {
    return declareSkirt(input, options);
  }
}
