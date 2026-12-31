import { AutoMovieArchetypeUnits } from "../../../primitives/physics/AutoMovieArchetypeUnits";

export const TRANSIT_TYRES = {
  r16c: {
    tyreWidth: 0.215,
    wheelDiameter: 16 * AutoMovieArchetypeUnits.INCH + 2 * 215 * AutoMovieArchetypeUnits.MILLIMETRE * 65 / 100,
  },
  r17c: {
    tyreWidth: 0.215,
    wheelDiameter: 17 * AutoMovieArchetypeUnits.INCH + 2 * 215 * AutoMovieArchetypeUnits.MILLIMETRE * 60 / 100,
  },
} as const;
