import type { AutoMovieArchetypeSaloonDoor } from "../../architecture/building/AutoMovieArchetypeSaloonDoor";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";

/**
 * Clear width in metres for each opening label. The first row supplies the
 * seedless selection.
 */
export const SALOON_DOOR_OPENINGS: Readonly<
  Record<
    AutoMovieArchetypeSaloonDoor.Opening,
    Readonly<Partial<Record<AutoMovieArchetypeSaloonDoor.Dimension, number>>>
  >
> = {
  "30in": { opening: 30 * AutoMovieArchetypeUnits.INCH },
  "32in": { opening: 32 * AutoMovieArchetypeUnits.INCH },
  "36in": { opening: 36 * AutoMovieArchetypeUnits.INCH },
};
