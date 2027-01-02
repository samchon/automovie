import { AutoMovieArchetypeUnits } from "../../../primitives/physics/AutoMovieArchetypeUnits";

export const GOLF_CLUB_REFERENCE = {
  driver: { length: 45.75 * AutoMovieArchetypeUnits.INCH, loft: 10.5, lie: 90, hoselDiameter: 0.0155, hoselLength: 0.02, headWidth: 0.11, headDepth: 0.1, headHeight: 0.06, shaftDiameter: 0.013, gripLength: 0.2667, gripDiameter: 0.024, mass: 0.29 },
  iron: { length: 37 * AutoMovieArchetypeUnits.INCH, loft: 30, lie: 90, hoselDiameter: 0.0155, hoselLength: 0.05, headWidth: 0.075, headDepth: 0.02, headHeight: 0.05, shaftDiameter: 0.013, gripLength: 0.2667, gripDiameter: 0.024, mass: 0.4 },
  putter: { length: 34 * AutoMovieArchetypeUnits.INCH, loft: 3, lie: 90, hoselDiameter: 0.0155, hoselLength: 0.03, headWidth: 0.1, headDepth: 0.025, headHeight: 0.03, shaftDiameter: 0.013, gripLength: 0.2667, gripDiameter: 0.024, mass: 0.5 },
} as const;
