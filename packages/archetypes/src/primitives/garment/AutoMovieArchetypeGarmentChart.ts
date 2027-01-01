import type { AutoMovieArchetypeGarmentPiece } from "./AutoMovieArchetypeGarmentPiece";
import type { IAutoMovieGarmentDeclaration } from "@automovie/interface";
import { declarePanel } from "../../internal/primitives/garment-piece/declarePanel";

/** Shared declarations for garment chart composition. */
export namespace AutoMovieArchetypeGarmentChart {
  /** Wrap a flat piece with ports for each run and opening lip. */
  export function panel(piece: IAutoMovieGarmentDeclaration.IPiece): AutoMovieArchetypeGarmentPiece.IBlock {
    return declarePanel(piece);
  }
}
