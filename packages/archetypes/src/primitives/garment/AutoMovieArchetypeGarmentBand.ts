import type { AutoMovieArchetypeGarmentPiece } from "./AutoMovieArchetypeGarmentPiece";
import { declareStrip } from "../../internal/primitives/garment-piece/declareStrip";

/** Shared declarations for garment band composition. */
export namespace AutoMovieArchetypeGarmentBand {
  /** Declare a rectangular strip with optional curved ends. */
  export function strip(
    params: AutoMovieArchetypeGarmentPiece.IStrip,
    curved?: readonly ("bottom" | "top")[],
  ): AutoMovieArchetypeGarmentPiece.IBlock {
    return declareStrip(params, curved);
  }
}
