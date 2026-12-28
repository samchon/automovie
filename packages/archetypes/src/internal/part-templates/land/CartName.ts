import type { CART_PART_UNITS } from "./CART_PART_UNITS";

/** A size of a carrier by its name. */
export type CartName = keyof typeof CART_PART_UNITS;
