import type {
  AutoMovieModelUnit,
  IAutoMovieModelBand,
  IAutoMovieModelValue,
} from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import type { AutoMovieArchetypeHandhold } from "../../../templates/architecture/AutoMovieArchetypeHandhold";
import { AutoMovieArchetypeUnits } from "../../../primitives/physics/AutoMovieArchetypeUnits";

const { INCH, MILLIMETRE } = AutoMovieArchetypeUnits;

const HANDHOLD_KINDS = ["pole", "strap"] as const;
const HANDHOLD_UNITS: Readonly<
  Record<"height" | "diameter" | "length" | "run" | "tape" | "mass", AutoMovieModelUnit>
> = {
  height: "m", diameter: "m", length: "m", run: "m", tape: "m", mass: "kg",
};
const HANDHOLD_COLORS = { pole: "#d9c21a", rail: "#b9bec4", strap: "#1d1d1d" } as const;
const HANDHOLD_BUILD = {
  loop: 200 * MILLIMETRE,
  opening: 0.13,
  clamp: 0.004,
  clampWidth: 1.5,
  swing: 80,
  give: 90,
} as const;
const HANDHOLD_STRAPS = {
  "625 mm, 100 g": { figures: { length: 0.625, mass: 0.1 } },
  "625 mm, 125 g": { figures: { length: 0.625, mass: 0.125 } },
  "625 mm, 150 g": { figures: { length: 0.625, mass: 0.15 } },
  "673 mm, 110 g": { figures: { length: 0.673, mass: 0.11 } },
  "673 mm, 135 g": { figures: { length: 0.673, mass: 0.135 } },
  "673 mm, 160 g": { figures: { length: 0.673, mass: 0.16 } },
} as const;
const SHARED: Readonly<Partial<Record<keyof typeof HANDHOLD_UNITS, IAutoMovieModelBand | IAutoMovieModelValue>>> = {
  height: AutoMovieArchetypeDraw.value("m", 70 * INCH, { type: "web" as const, title: "Duluth Transit handrail specification", address: "https://www.duluthtransit.com/" as const }),
  diameter: AutoMovieArchetypeDraw.band("m", 1.25 * INCH, 1.5 * INCH, { type: "web" as const, title: "49 CFR 38.29 transit handhold diameter", address: "https://www.ecfr.gov/" as const }),
};
const HANDHOLD_BANDS: Readonly<Record<AutoMovieArchetypeHandhold.Kind, typeof SHARED>> = {
  pole: SHARED,
  strap: SHARED,
};

export const HANDHOLD_CONSTANTS = { HANDHOLD_KINDS, HANDHOLD_UNITS, HANDHOLD_COLORS, HANDHOLD_BUILD, HANDHOLD_STRAPS, HANDHOLD_BANDS };
