import type { IAutoMovieGarmentDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeGarmentPiece } from "../../../../../primitives/garment/AutoMovieArchetypeGarmentPiece";
import type { AutoMovieArchetypeCoat } from "../../../../../templates/garments/AutoMovieArchetypeCoat";
import type { AutoMovieArchetypeShirt } from "../../../../../templates/garments/AutoMovieArchetypeShirt";
import { declareShirtBlock } from "../../AutoMovieArchetypeShirt/garment-shirt/declareShirtBlock";
import { declareCoat } from "./declareCoat";

export function declareCoatBlock(
  params: AutoMovieArchetypeCoat.IParams<IAutoMovieGarmentDeclaration.Formula>,
  options?: AutoMovieArchetypeShirt.IBlockOptions,
): AutoMovieArchetypeGarmentPiece.IBlock {
  const [cut, style] = declareCoat(params, options?.attachedWaist);
  return declareShirtBlock(cut, options, style);
}
