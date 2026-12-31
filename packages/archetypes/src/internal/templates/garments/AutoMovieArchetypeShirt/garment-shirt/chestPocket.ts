import type { IAutoMovieGarmentDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeShirt } from "../../../../../templates/garments/AutoMovieArchetypeShirt";
import { JAEGER_POCKET } from "./JAEGER_POCKET";

/** The chest pocket with what the author states in place of its shares. */
export function chestPocket(
  { breastPocket }: Pick<AutoMovieArchetypeShirt.IParams<IAutoMovieGarmentDeclaration.Formula>, "breastPocket">,
): AutoMovieArchetypeShirt.IPocket {
  return {
    ...JAEGER_POCKET,
    ...(typeof breastPocket === "object" ? breastPocket : {}),
  };
}
