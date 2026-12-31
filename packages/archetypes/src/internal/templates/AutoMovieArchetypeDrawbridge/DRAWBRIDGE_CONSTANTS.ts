import type { AutoMovieModelUnit } from "@automovie/interface";

const DRAWBRIDGE_BUILD = { planks: 14, joint: 0.008, sill: { height: 0.4, depth: 0.3 }, rest: { height: 0.2, depth: 0.25 } } as const;
const DRAWBRIDGE_COLORS = { planks: "#7b5f42", beams: "#5a4430", pin: "#4a3a2b", sills: "#64503b" } as const;
const DRAWBRIDGE_UNITS: Readonly<Record<"length" | "width" | "plank" | "beam" | "beamDepth" | "joint" | "pin" | "raise", AutoMovieModelUnit>> = {
  length: "m", width: "m", plank: "m", beam: "m", beamDepth: "m", joint: "m", pin: "m", raise: "degrees",
};
const DRAWBRIDGE_REFERENCE = { length: 4, width: 2.6, plank: 0.06, beam: 0.2, pin: 0.14, raise: 85 } as const;

export const DRAWBRIDGE_CONSTANTS = { DRAWBRIDGE_BUILD, DRAWBRIDGE_COLORS, DRAWBRIDGE_UNITS, DRAWBRIDGE_REFERENCE };
