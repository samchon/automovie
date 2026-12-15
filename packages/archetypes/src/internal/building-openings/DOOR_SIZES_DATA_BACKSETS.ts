import type { AutoMovieArchetypeDoor } from "../../architecture/building/AutoMovieArchetypeDoor";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import type { DoorSizesDataFigures } from "./DoorSizesDataFigures";

/**
 * A cylindrical lock's backsets, the Schlage ND's, which a lever and a knob
 * share and a sliding door's pull is set at.
 */
export const DOOR_SIZES_DATA_BACKSETS: Readonly<
  Record<AutoMovieArchetypeDoor.Backset, DoorSizesDataFigures>
> = {
  "2-3/8in": { backset: (2 + 3 / 8) * AutoMovieArchetypeUnits.INCH },
  "2-3/4in": { backset: (2 + 3 / 4) * AutoMovieArchetypeUnits.INCH },
};
