import type { AutoMovieModelUnit, IAutoMovieModelBand, IAutoMovieModelValue } from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeUnits } from "../../../primitives/physics/AutoMovieArchetypeUnits";

const { FOOT, INCH, POUND } = AutoMovieArchetypeUnits;
const JERSEY_SOURCE = { type: "web" as const, title: "FHWA-RD-89-036 New Jersey shape concrete barrier", address: "https://rosap.ntl.bts.gov/" as const };

const JERSEY_BARRIER_COLORS = { block: "#b5b2aa" } as const;
const JERSEY_BARRIER_UNITS: Readonly<Record<
  "length" | "height" | "width" | "top" | "curb" | "lowerFace" | "lowerAngle" | "massPerMetre" | "lowerRun" | "mass",
  AutoMovieModelUnit
>> = {
  curb: "m", height: "m", length: "m", lowerAngle: "degrees",
  lowerFace: "m", lowerRun: "m", massPerMetre: "kg/m", mass: "kg", top: "m", width: "m",
};
const JERSEY_BARRIER_BANDS: Readonly<Partial<Record<
  "length" | "height" | "width" | "top" | "curb" | "lowerFace" | "lowerAngle" | "massPerMetre",
  IAutoMovieModelBand | IAutoMovieModelValue
>>> = {
  length: AutoMovieArchetypeDraw.band("m", 3 * FOOT, 30 * FOOT, JERSEY_SOURCE),
  height: AutoMovieArchetypeDraw.value("m", 32 * INCH, JERSEY_SOURCE),
  width: AutoMovieArchetypeDraw.value("m", 24 * INCH, JERSEY_SOURCE),
  top: AutoMovieArchetypeDraw.value("m", 6 * INCH, JERSEY_SOURCE),
  curb: AutoMovieArchetypeDraw.value("m", 3 * INCH, JERSEY_SOURCE),
  lowerFace: AutoMovieArchetypeDraw.value("m", 10 * INCH, JERSEY_SOURCE),
  lowerAngle: AutoMovieArchetypeDraw.value("degrees", 55, JERSEY_SOURCE),
  massPerMetre: AutoMovieArchetypeDraw.band("kg/m", (450 * POUND) / FOOT, (550 * POUND) / FOOT, { ...JERSEY_SOURCE, reads: "per metre" }),
};
const JERSEY_BARRIER_REFERENCE = {
  length: 10 * FOOT, height: 32 * INCH, width: 24 * INCH, top: 6 * INCH,
  curb: 3 * INCH, lowerFace: 10 * INCH, lowerAngle: 55, massPerMetre: (500 * POUND) / FOOT,
} as const;

export const JERSEY_BARRIER_CONSTANTS = { JERSEY_BARRIER_COLORS, JERSEY_BARRIER_UNITS, JERSEY_BARRIER_BANDS, JERSEY_BARRIER_REFERENCE };
