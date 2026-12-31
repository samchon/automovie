import type { AutoMovieModelUnit, IAutoMovieModelValue } from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeUnits } from "../../../primitives/physics/AutoMovieArchetypeUnits";

const { INCH } = AutoMovieArchetypeUnits;
const DARLING = { type: "web" as const, title: "American Flow Control Darling hydrant drawing", address: "https://www.american-usa.com/" as const };
const MUELLER = { type: "web" as const, title: "Mueller Centurion A-403 submittal drawing FH-10018 revision C", address: "https://www.muellercompany.com/sites/muellercompany.com/files/uploads/media/fh-10018_rev-c.pdf" as const };

const FIRE_HYDRANT_COLORS = { body: "#c8102e", nut: "#8a8d91" } as const;
const FIRE_HYDRANT_UNITS: Readonly<Record<
  | "diameter" | "height" | "hoseBore" | "hoseReach" | "mass"
  | "nozzleHeight" | "nut" | "nutHeight" | "nutTurn" | "pumperBore" | "pumperReach",
  AutoMovieModelUnit
>> = {
  diameter: "m", height: "m", hoseBore: "m", hoseReach: "m", mass: "kg",
  nozzleHeight: "m", nut: "m", nutHeight: "m", nutTurn: "degrees", pumperBore: "m", pumperReach: "m",
};
const FIRE_HYDRANT_BANDS: Readonly<Partial<Record<keyof typeof FIRE_HYDRANT_UNITS, IAutoMovieModelValue>>> = {
  height: AutoMovieArchetypeDraw.value("m", 30.5 * INCH, DARLING),
  nozzleHeight: AutoMovieArchetypeDraw.value("m", 18 * INCH, DARLING),
  pumperReach: AutoMovieArchetypeDraw.value("m", 8.84 * INCH, DARLING),
  hoseReach: AutoMovieArchetypeDraw.value("m", 8.48 * INCH, DARLING),
  pumperBore: AutoMovieArchetypeDraw.value("m", 4.5 * INCH, MUELLER),
  hoseBore: AutoMovieArchetypeDraw.value("m", 2.5 * INCH, MUELLER),
  nut: AutoMovieArchetypeDraw.value("m", 1.5 * INCH, MUELLER),
};
const FIRE_HYDRANT_REFERENCE = { diameter: 0.22, mass: 120 } as const;

export const FIRE_HYDRANT_CONSTANTS = { FIRE_HYDRANT_COLORS, FIRE_HYDRANT_UNITS, FIRE_HYDRANT_BANDS, FIRE_HYDRANT_REFERENCE };
