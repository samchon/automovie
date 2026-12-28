import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { CART_PART_UNITS } from "./CART_PART_UNITS";
import type { CartName } from "./CartName";

/** Every size of a carrier as the dimension that its draw decides. */
export const CART_SIZE = Object.fromEntries(
  Object.keys(CART_PART_UNITS).map((name) => [name, { dimension: name }]),
) as unknown as Readonly<Record<CartName, IAutoMovieModelDeclaration.IQuantity<CartName>>>;
