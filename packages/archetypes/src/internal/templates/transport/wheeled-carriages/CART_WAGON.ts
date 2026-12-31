import { AutoMovieArchetypeUnits } from "../../../../primitives/physics/AutoMovieArchetypeUnits";
import type { ICartWagon } from "./ICartWagon";

/**
 * A wagon's places beyond its dimension bands, from the Army's specification
 * where it gives them.
 */
export const CART_WAGON: Readonly<ICartWagon> = {
  drop: 24 * AutoMovieArchetypeUnits.INCH,
  bed: 0.15,
};
