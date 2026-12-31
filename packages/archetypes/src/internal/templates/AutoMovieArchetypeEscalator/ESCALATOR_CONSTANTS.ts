import type { AutoMovieModelUnit, IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";

const KONE_ESC = { type: "web" as const, title: "KONE TravelMaster 110 planning guide", address: "https://www.kone.com/" as const };

const ESCALATOR_BUILD = {
  pitch: 0.4,
  turn: 0.35,
  skirt: { above: 0.25, thickness: 0.02, gap: 0.005 },
  balustrade: { thickness: 0.01, opacity: 0.3 },
} as const;
const ESCALATOR_COLORS = {
  landings: "#8a8f96",
  steps: "#3a3f46",
  skirts: "#a7abb0",
  panels: "#b9cbd2",
  rails: "#111111",
} as const;
const ESCALATOR_UNITS: Readonly<
  Record<
    | "rise" | "width" | "handrail" | "incline" | "speed" | "landing" | "railOffset" | "railDiameter" | "flat" | "mass"
    | "level" | "upperRadius" | "lowerRadius" | "halfIncline"
    | "lowerProjection" | "upperProjection" | "lowerRun" | "upperRun"
    | "tangentRise" | "tangentLength" | "tangentRun",
    AutoMovieModelUnit
  >
> = {
  rise: "m", width: "m", handrail: "m", incline: "degrees", speed: "m/s",
  landing: "m", railOffset: "m", railDiameter: "m", flat: "m", mass: "kg",
  level: "", upperRadius: "m", lowerRadius: "m", halfIncline: "degrees",
  lowerProjection: "m", upperProjection: "m", lowerRun: "m", upperRun: "m",
  tangentRise: "m", tangentLength: "m", tangentRun: "m",
};
const ESCALATOR_TRANSITIONS = {
  threshold: 6,
  low: { level: 2, upperRadius: 1, lowerRadius: 1 },
  high: { level: 3, upperRadius: 1, lowerRadius: 1 },
  0.65: { level: 3, upperRadius: 1.5, lowerRadius: 1 },
  0.75: { level: 4, upperRadius: 2.6, lowerRadius: 2 },
} as const;
const ESCALATOR_REFERENCE = {
  rise: 4, width: 1.0, handrail: 0.9, incline: 30, speed: 0.5,
  landing: 1, railOffset: 0.1, railDiameter: 0.08, flat: 1.2, mass: 7500,
} as const;
const ESCALATOR_BANDS: Readonly<Partial<Record<keyof typeof ESCALATOR_UNITS, IAutoMovieModelBand>>> = {
  width: AutoMovieArchetypeDraw.band("m", 0.58, 1.1, KONE_ESC),
  handrail: AutoMovieArchetypeDraw.band("m", 0.9, 1.1, KONE_ESC),
};

export const ESCALATOR_CONSTANTS = {
  ESCALATOR_BUILD,
  ESCALATOR_COLORS,
  ESCALATOR_UNITS,
  ESCALATOR_TRANSITIONS,
  ESCALATOR_REFERENCE,
  ESCALATOR_BANDS,
};
