import { AutoMovieArchetypeUnits } from "../../../primitives/physics/AutoMovieArchetypeUnits";

export const RANGER_TYRES = {
  r17: {
    tyreWidth: 0.255,
    wheelDiameter: 17 * AutoMovieArchetypeUnits.INCH + 2 * 255 * AutoMovieArchetypeUnits.MILLIMETRE * 70 / 100,
  },
  r18: {
    tyreWidth: 0.255,
    wheelDiameter: 18 * AutoMovieArchetypeUnits.INCH + 2 * 255 * AutoMovieArchetypeUnits.MILLIMETRE * 65 / 100,
  },
} as const;
