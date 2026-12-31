import type { IAutoMovieGarmentDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeGarmentPiece } from "../../../../../primitives/garment/AutoMovieArchetypeGarmentPiece";
import type { AutoMovieArchetypeHoodie } from "../../../../../templates/garments/AutoMovieArchetypeHoodie";
import type { AutoMovieArchetypeShirt } from "../../../../../templates/garments/AutoMovieArchetypeShirt";
import { declareShirtBlock } from "../../AutoMovieArchetypeShirt/garment-shirt/declareShirtBlock";
import { declareHoodie } from "./declareHoodie";

export function declareHoodieBlock(
  params: AutoMovieArchetypeHoodie.IParams<IAutoMovieGarmentDeclaration.Formula>,
  options?: AutoMovieArchetypeShirt.IBlockOptions,
): AutoMovieArchetypeGarmentPiece.IBlock {
  const [cut, style] = declareHoodie(params, options?.attachedWaist);
  return declareShirtBlock(cut, options, style);
}
