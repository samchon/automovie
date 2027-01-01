import type { IAutoMovieGarmentDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeGarmentPiece } from "../../../../../primitives/garment/AutoMovieArchetypeGarmentPiece";
import type { AutoMovieArchetypeHoodie } from "../../../../../templates/garments/AutoMovieArchetypeHoodie";
import { AutoMovieArchetypeShirt } from "../../../../../templates/garments/AutoMovieArchetypeShirt";
import { declareHoodie } from "./declareHoodie";

export function declareHoodieBlock(
  params: AutoMovieArchetypeHoodie.IParams<IAutoMovieGarmentDeclaration.Formula>,
  options?: AutoMovieArchetypeShirt.IBlockOptions,
): AutoMovieArchetypeGarmentPiece.IBlock {
  const [cut, style] = declareHoodie(params, options?.attachedWaist);
  return AutoMovieArchetypeShirt.block(cut, options, style);
}
