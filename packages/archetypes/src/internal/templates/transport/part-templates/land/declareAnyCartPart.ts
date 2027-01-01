import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeShoppingTrolley } from "../../../../../templates/vehicles/AutoMovieArchetypeShoppingTrolley";
import { AutoMovieArchetypeWheelbarrow } from "../../../../../templates/vehicles/AutoMovieArchetypeWheelbarrow";
import type { AutoMovieArchetypeCart } from "../../support/AutoMovieArchetypeCart";
import { declareCartPart } from "./declareCartPart";

/** Route any cart kind (`trolley`, `wheelbarrow`, named drawn kind, or `own`) to its transport builder. */
export function declareAnyCartPart(
  params: AutoMovieArchetypeCart.IPartParams = { kind: "cart" },
): IAutoMoviePartAssembly {
  if (params.kind === "trolley") {
    const { kind: _kind, ...rest } = params;
    return AutoMovieArchetypeShoppingTrolley.part(rest);
  }
  if (params.kind === "wheelbarrow") {
    const { kind: _kind, ...rest } = params;
    return AutoMovieArchetypeWheelbarrow.part(rest);
  }
  return declareCartPart(params);
}
