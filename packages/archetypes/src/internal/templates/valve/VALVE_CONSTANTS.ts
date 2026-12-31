import type { AutoMovieModelUnit } from "@automovie/interface";

const VALVE_UNITS: Readonly<
  Record<
    | "bore" | "height" | "wheel" | "pipeLength" | "pipeWall" | "bodyDiameter" | "bodyLength"
    | "gateThickness" | "stemLead" | "bonnetDiameter" | "bonnetHeight" | "stemDiameter"
    | "rimDiameter" | "spokeDiameter" | "mass",
    AutoMovieModelUnit
  >
> = {
  bore: "m", height: "m", wheel: "m", pipeLength: "m", pipeWall: "m", bodyDiameter: "m", bodyLength: "m",
  gateThickness: "m", stemLead: "m", bonnetDiameter: "m", bonnetHeight: "m", stemDiameter: "m",
  rimDiameter: "m", spokeDiameter: "m", mass: "kg",
};
const VALVE_MODELS = {
  "4in": { bore: 0.1, height: 0.61, wheel: 0.254 },
  "6in": { bore: 0.15, height: 0.789, wheel: 0.305 },
} as const satisfies Readonly<Record<string, Readonly<Partial<Record<keyof typeof VALVE_UNITS, number>>>>>;
const VALVE_COLORS = { body: "#4d5357", wheel: "#c8102e", stem: "#b9bec4" } as const;
const VALVE_REFERENCE = {
  "4in": { pipeLength: 0.65, pipeWall: 0.008, bodyDiameter: 0.2, bodyLength: 0.23, bonnetDiameter: 0.13, bonnetHeight: 0.25, gateThickness: 0.03, stemLead: 0.008, stemDiameter: 0.024, rimDiameter: 0.02, spokeDiameter: 0.014, mass: 65 },
  "6in": { pipeLength: 0.65, pipeWall: 0.008, bodyDiameter: 0.26, bodyLength: 0.28, bonnetDiameter: 0.18, bonnetHeight: 0.3, gateThickness: 0.03, stemLead: 0.008, stemDiameter: 0.024, rimDiameter: 0.02, spokeDiameter: 0.014, mass: 105 },
} as const;

export const VALVE_CONSTANTS = { VALVE_UNITS, VALVE_MODELS, VALVE_COLORS, VALVE_REFERENCE };
