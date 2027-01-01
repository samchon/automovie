import type { AutoMovieArchetypeGarmentPiece } from "./AutoMovieArchetypeGarmentPiece";
import { declareStrap } from "../../internal/primitives/garment-piece/declareStrap";

/** Shared declarations for garment strap composition. */
export namespace AutoMovieArchetypeGarmentStrap {
  /** Declare a strip with optional end overlays onto another panel. */
  export function strap(params: AutoMovieArchetypeGarmentPiece.IStrap): AutoMovieArchetypeGarmentPiece.IBlock {
    return declareStrap(params);
  }
}
