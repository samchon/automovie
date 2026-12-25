import type { IAutoMovieModelOption } from "@automovie/interface";

import type { AutoMovieArchetypeSaloonDoor } from "../../models/architecture/building/AutoMovieArchetypeSaloonDoor";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";

/**
 * Clear width in metres for each opening label.
 */
export const SALOON_DOOR_OPENINGS = {
  "30in": { figures: { opening: 30 * AutoMovieArchetypeUnits.INCH } },
  "32in": { figures: { opening: 32 * AutoMovieArchetypeUnits.INCH } },
  "36in": { figures: { opening: 36 * AutoMovieArchetypeUnits.INCH } },
} satisfies Readonly<
  Record<string, IAutoMovieModelOption<AutoMovieArchetypeSaloonDoor.Dimension>>
>;
