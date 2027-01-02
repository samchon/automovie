import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { declareHandCart } from "../../../hand-cart/declareHandCart";
import type { AutoMovieArchetypeCart } from "../../support/AutoMovieArchetypeCart";
import { declareCartPart } from "./declareCartPart";

/** Route any cart kind (`trolley`, `wheelbarrow`, named drawn kind, or `own`) to its transport builder. */
export function declareAnyCartPart(
  params: AutoMovieArchetypeCart.IPartParams = { kind: "cart" },
): IAutoMoviePartAssembly {
  if (params.kind === "trolley" || params.kind === "wheelbarrow")
    return declareHandCart(params);
  return declareCartPart(params);
}
