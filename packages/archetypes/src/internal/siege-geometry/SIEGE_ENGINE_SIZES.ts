import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import { SIEGE_ENGINE_REFERENCE } from "./SIEGE_ENGINE_REFERENCE";

/** What both reference engines measure, with what an author states of any other one. */
export const SIEGE_ENGINE_SIZES = {
  trebuchet: {
    ...SIEGE_ENGINE_REFERENCE.trebuchet,
    release: 70,
    armMass: 450,
    frameWidth: 2,
    winchRadius: 0.4,
    winchRatio: 15,
    mass: 6000,
  },
  mangonel: {
    ...SIEGE_ENGINE_REFERENCE.mangonel,
    counterweight: 500,
    cocked: 0,
    release: 60,
    armMass: 60,
    frameWidth: 12 * AutoMovieArchetypeUnits.FOOT,
    winchRadius: 0.4,
    winchRatio: 15,
    mass: 450,
  },
} as const;
