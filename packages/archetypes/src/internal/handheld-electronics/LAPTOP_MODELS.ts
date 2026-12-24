import type { AutoMovieArchetypeLaptop } from "../../models/props/instrument/AutoMovieArchetypeLaptop";

/**
 * Laptops by their closed height.
 *
 * @reference Apple, 13-inch MacBook Air specifications,
 *   https://support.apple.com/en-us/122209: `air13`.
 * @reference Apple, 15-inch MacBook Air specifications,
 *   https://support.apple.com/en-us/122210: `air15`.
 */
export const LAPTOP_MODELS: Readonly<
  Record<
    AutoMovieArchetypeLaptop.Model,
    Readonly<Record<"width" | "depth" | "closedHeight" | "mass", number>>
  >
> = {
  air13: {
    width: 0.3041,
    depth: 0.215,
    closedHeight: 0.0113,
    mass: 1.24,
  },
  air15: {
    width: 0.3404,
    depth: 0.2376,
    closedHeight: 0.0115,
    mass: 1.51,
  },
};
