import type { AutoMovieArchetypePillow } from "../../models/props/household/AutoMovieArchetypePillow";
import { CUSHION_SWELLING } from "../soft-cushion/CUSHION_SWELLING";

/** How a pillow is stuffed. The sizes are estimates that an author can state over. */
export const PILLOW_BUILD: AutoMovieArchetypePillow.IBuild = {
  swelling: CUSHION_SWELLING,
  corner: 0.46,
};
