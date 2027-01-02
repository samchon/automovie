import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeCart } from "../../../../../templates/vehicles/AutoMovieArchetypeCart";
import { AutoMovieArchetypeShoppingTrolley } from "../../../../../templates/vehicles/AutoMovieArchetypeShoppingTrolley";
import { AutoMovieArchetypeWheelbarrow } from "../../../../../templates/vehicles/AutoMovieArchetypeWheelbarrow";

/** Hand carts take their wheel and grip declarations from the chosen carrier. */
export function declareHandCart(
  params: Extract<AutoMovieArchetypeCart.IPartParams, { kind: "trolley" | "wheelbarrow" }>,
): IAutoMoviePartAssembly {
  if (params.kind === "trolley") {
    const { kind: _kind, ...basket } = params;
    return AutoMovieArchetypeShoppingTrolley.part(basket);
  }
  const { kind: _kind, ...tray } = params;
  return AutoMovieArchetypeWheelbarrow.part(tray);
}
