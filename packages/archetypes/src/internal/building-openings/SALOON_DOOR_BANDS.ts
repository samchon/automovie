import type { AutoMovieArchetypeSaloonDoor } from "../../architecture/building/AutoMovieArchetypeSaloonDoor";
import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import { SALOON_DOOR_DOORS } from "./SALOON_DOOR_DOORS";
import { SALOON_DOOR_GAP } from "./SALOON_DOOR_GAP";

/**
 * Admitted height, thickness, lower gap and mass ranges for the paired
 * leaves.
 */
export const SALOON_DOOR_BANDS: Readonly<
  Record<
    Exclude<AutoMovieArchetypeSaloonDoor.Dimension, "opening">,
    IAutoMovieArchetypeBand
  >
> = {
  height: AutoMovieArchetypeBand.metres(
    40 * AutoMovieArchetypeUnits.INCH,
    40 * AutoMovieArchetypeUnits.INCH,
    SALOON_DOOR_DOORS,
  ),
  thickness: AutoMovieArchetypeBand.metres(
    0.75 * AutoMovieArchetypeUnits.INCH,
    0.75 * AutoMovieArchetypeUnits.INCH,
    SALOON_DOOR_DOORS,
  ),
  gap: AutoMovieArchetypeBand.metres(
    18 * AutoMovieArchetypeUnits.INCH,
    24 * AutoMovieArchetypeUnits.INCH,
    SALOON_DOOR_GAP,
    true,
  ),
  mass: AutoMovieArchetypeBand.of(
    "kg",
    8,
    16,
    AutoMovieArchetypeBand.TYPICAL_MASS,
    true,
  ),
};
