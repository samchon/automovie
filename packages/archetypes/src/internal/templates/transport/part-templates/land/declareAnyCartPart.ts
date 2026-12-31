import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeCart } from "../../support/AutoMovieArchetypeCart";
import { declareCartPart } from "./declareCartPart";
import { declareShoppingTrolleyPart } from "./declareShoppingTrolleyPart";
import { declareWheelbarrowPart } from "./declareWheelbarrowPart";

/** Route any cart kind (`trolley`, `wheelbarrow`, named drawn kind, or `own`) to its transport builder. */
export function declareAnyCartPart(
  params: AutoMovieArchetypeCart.IPartParams = { kind: "cart" },
): IAutoMoviePartAssembly {
  if (params.kind === "trolley") {
    const { kind: _kind, ...rest } = params;
    return declareShoppingTrolleyPart(rest);
  }
  if (params.kind === "wheelbarrow") {
    const { kind: _kind, ...rest } = params;
    return declareWheelbarrowPart(rest);
  }
  return declareCartPart(params);
}
