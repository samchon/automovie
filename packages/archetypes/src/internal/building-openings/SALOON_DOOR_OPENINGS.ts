import type { IAutoMovieModelOption } from "@automovie/interface";

import type { AutoMovieArchetypeSaloonDoor } from "../../models/architecture/building/AutoMovieArchetypeSaloonDoor";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";

/**
 * Clear width in metres for each opening label. The first row supplies the
 * seedless selection.
 */
export const SALOON_DOOR_OPENINGS: Readonly<
  Record<
    AutoMovieArchetypeSaloonDoor.Opening,
    IAutoMovieModelOption<AutoMovieArchetypeSaloonDoor.Dimension>
  >
> = {
  "30in": { figures: { opening: 30 * AutoMovieArchetypeUnits.INCH } },
  "32in": { figures: { opening: 32 * AutoMovieArchetypeUnits.INCH } },
  "36in": { figures: { opening: 36 * AutoMovieArchetypeUnits.INCH } },
};
