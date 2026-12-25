import type { AutoMovieArchetypeCart } from "../../models/vehicles/land/AutoMovieArchetypeCart";
import { CART_ACOUSTICS } from "./CART_ACOUSTICS";
import { CART_LIMITS } from "./CART_LIMITS";
import { CART_NAMES } from "./CART_NAMES";
import { CART_REFERENCE } from "./CART_REFERENCE";
import { CART_RESTS } from "./CART_RESTS";
import type { ICartBuild } from "./ICartBuild";
import type { ICartDesign } from "./ICartDesign";
import { catalogueCart } from "./catalogueCart";

/**
 * A named carrier: what the tables hold under its name, beside the parts that its
 * own function gives it.
 *
 * @param harnessed Whether its shafts are fitted to a horse.
 */
export function designCart(
  kind: AutoMovieArchetypeCart.Kind,
  build: ICartBuild,
  params: Omit<AutoMovieArchetypeCart.IParams, "kind">,
  harnessed: boolean = false,
): ICartDesign {
  return {
    kind,
    name: CART_NAMES[kind],
    acoustic: CART_ACOUSTICS[kind],
    rests: CART_RESTS[kind],
    build,
    limits: CART_LIMITS[kind],
    reference: CART_REFERENCE[kind],
    catalogue: catalogueCart(kind, params, harnessed),
  };
}
