import type { AutoMovieArchetypeTrousers } from "./AutoMovieArchetypeTrousers";
import type { AutoMovieArchetypeGarmentPiece } from "../../primitives/garment/AutoMovieArchetypeGarmentPiece";
import type { IAutoMovieGarmentDeclaration } from "@automovie/interface";
import { declareTrousers } from "../../internal/templates/garments/AutoMovieArchetypeTrousers/garment-trousers/declareTrousers";

/** Shared declarations for trousers block composition. */
export namespace AutoMovieArchetypeTrousersBlock {
  /** Each waist port follows its mirrored or unmirrored panel around closed darts. */
  export function block(
    params: AutoMovieArchetypeTrousers.IParams<IAutoMovieGarmentDeclaration.Formula>,
    options?: AutoMovieArchetypeTrousers.IBlockOptions,
  ): AutoMovieArchetypeGarmentPiece.IBlock {
    return declareTrousers(params, options);
  }
}
