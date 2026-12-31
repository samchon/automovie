import { AutoMovieArchetypeUnits } from "../../../primitives/physics/AutoMovieArchetypeUnits";

/** Synthetic construction inputs in metres and kilograms for practical-light specimens. */
export const LIGHT_INPUTS = {
  candle: { kind: "candle", length: 0.255, diameter: 0.022, mass: 0.0645 },
  fireTorch: {
    kind: "fireTorch",
    length: 20 * AutoMovieArchetypeUnits.INCH,
    diameter: 0.035,
    headDiameter: 0.065,
    mass: 0.235,
  },
  pendant: { kind: "pendant", mass: 1.36 },
  tableLamp: { kind: "tableLamp", mass: 0.62 + 0.19 },
  floorLamp: { kind: "floorLamp" },
  lantern: { kind: "lantern", fount: 0.09, wire: 0.003 },
} as const;
