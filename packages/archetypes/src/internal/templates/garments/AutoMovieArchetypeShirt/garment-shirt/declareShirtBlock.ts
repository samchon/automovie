import type { IAutoMovieGarmentDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeGarmentPiece } from "../../../../../primitives/garment/AutoMovieArchetypeGarmentPiece";
import type { AutoMovieArchetypeShirt } from "../../../../../templates/garments/AutoMovieArchetypeShirt";
import { declareShirt } from "./declareShirt";
import { shirtStyle } from "./shirtStyle";
import { upperBlock } from "./upperBlock";

export function declareShirtBlock(
  params: AutoMovieArchetypeShirt.IDraft<IAutoMovieGarmentDeclaration.Formula>,
  options?: AutoMovieArchetypeShirt.IBlockOptions,
  style?: Omit<AutoMovieArchetypeShirt.IStyle, "attachedWaist">,
): AutoMovieArchetypeGarmentPiece.IBlock {
  return upperBlock(
    params,
    (cut, attached) => declareShirt(undefined, cut, style === undefined
      ? shirtStyle(cut, attached)
      : { ...style, attachedWaist: attached ? true : undefined }),
    options,
  );
}
