import type { AutoMovieArchetypeUnderwear } from "./AutoMovieArchetypeUnderwear";
import type { AutoMovieArchetypeGarmentPiece } from "../../primitives/garment/AutoMovieArchetypeGarmentPiece";
import { underwearPanels } from "../../internal/templates/garments/AutoMovieArchetypeUnderwear/underwear/underwearPanels";

/** Shared declarations for underwear block composition. */
export namespace AutoMovieArchetypeUnderwearBlock {
  /**
   * Expose the four `waist.<quarter>` ports of briefs or boxer briefs.
   * A bra exposes `band.<quarter>` at its underbust band.
   * The front quarters of boxer briefs include the side panels up to the back joins.
   */
  export function block(
    garment: keyof AutoMovieArchetypeUnderwear.ICuts,
    params: AutoMovieArchetypeUnderwear.IBlockDraft,
    options?: AutoMovieArchetypeUnderwear.IBlockOptions,
  ): AutoMovieArchetypeGarmentPiece.IBlock {
    return underwearPanels(garment, params, options);
  }
}
