import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";

/**
 * What the maker's skipping ropes share, metres: the coated cable's diameter of
 * 3/32 in and the 7/8 in grip that each handle tapers to. `JUMP_ROPE_ROGUE_SOURCE`
 * names the pages.
 */
export const JUMP_ROPE_ROGUE: Readonly<Record<"cord" | "gripDiameter", number>> = {
  cord: (3 / 32) * AutoMovieArchetypeUnits.INCH,
  gripDiameter: (7 / 8) * AutoMovieArchetypeUnits.INCH,
};
