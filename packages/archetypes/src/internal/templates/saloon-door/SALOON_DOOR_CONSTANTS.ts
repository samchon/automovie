import type { AutoMovieModelUnit, IAutoMovieModelOption, IAutoMovieModelValue } from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeUnits } from "../../../primitives/physics/AutoMovieArchetypeUnits";

const SALOON_DOOR_DOORS = {
  type: "web" as const,
  title: "Swinging Cafe Doors, Timeless Craftsman Beadboard saloon doors",
  address: "https://swingingcafedoors.com/timeless-craftsman-beadboard-saloon-doors" as const,
  reads: '"Doors Measure 40" in Height", "3/4" Thick", for "30",32",36" Door Opening Sizes", hardware "double action"',
};

const SALOON_DOOR_UNITS: Readonly<
  Record<"opening" | "height" | "thickness" | "gap" | "mass", AutoMovieModelUnit>
> = {
  opening: "m",
  height: "m",
  thickness: "m",
  gap: "m",
  mass: "kg",
};

const SALOON_DOOR_OPENINGS = {
  "30in": { figures: { opening: 30 * AutoMovieArchetypeUnits.INCH } },
  "32in": { figures: { opening: 32 * AutoMovieArchetypeUnits.INCH } },
  "36in": { figures: { opening: 36 * AutoMovieArchetypeUnits.INCH } },
} satisfies Readonly<Record<string, IAutoMovieModelOption<keyof typeof SALOON_DOOR_UNITS>>>;

const SALOON_DOOR_BUILD = {
  swing: 125,
  jamb: 0.005,
  meeting: 0.003,
  spring: { stiffness: 7, damping: 0.6, friction: 0.05 },
} as const;

const SALOON_DOOR_BANDS: Readonly<Record<"height" | "thickness", IAutoMovieModelValue>> = {
  height: AutoMovieArchetypeDraw.value("m", 40 * AutoMovieArchetypeUnits.INCH, SALOON_DOOR_DOORS),
  thickness: AutoMovieArchetypeDraw.value("m", 0.75 * AutoMovieArchetypeUnits.INCH, SALOON_DOOR_DOORS),
};

const SALOON_DOOR_COLOR = "#8a5a2b";

/** Single-export static tables for `AutoMovieArchetypeSaloonDoor`. */
export const SALOON_DOOR_CONSTANTS = {
  SALOON_DOOR_UNITS,
  SALOON_DOOR_OPENINGS,
  SALOON_DOOR_BUILD,
  SALOON_DOOR_BANDS,
  SALOON_DOOR_COLOR,
};
