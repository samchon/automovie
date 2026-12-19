import type { AutoMovieArchetypeMule } from "../../models/animals/domestic/AutoMovieArchetypeMule";
import type { AutoMovieArchetypeEquine } from "../../models/animals/equine/AutoMovieArchetypeEquine";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";

/**
 * Each sex's read figures, the default first: Velásquez Mosquera, Corrales
 * Alvarez and Bespalhok Jacometo 2020, Acta Sci Anim Sci 42:e46379, p. 3,
 * Table 1, means of 55 females and 39 males, each weighed: height at the
 * withers 130.40 and 135.28 cm, thoracic perimeter 147.85 and 152.58 cm, body
 * weight 275.36 and 298.88 kg
 * (https://www.redalyc.org/journal/3031/303162575011/303162575011.pdf).
 */
export const MULE_RECIPE_MEASURES: Readonly<
  Record<
    AutoMovieArchetypeMule.Sex,
    Readonly<Partial<Record<AutoMovieArchetypeEquine.Dimension, number>>>
  >
> = {
  female: {
    withersHeight: 130.4 * AutoMovieArchetypeUnits.CENTIMETRE,
    girth: 147.85 * AutoMovieArchetypeUnits.CENTIMETRE,
    mass: 275.36,
  },
  male: {
    withersHeight: 135.28 * AutoMovieArchetypeUnits.CENTIMETRE,
    girth: 152.58 * AutoMovieArchetypeUnits.CENTIMETRE,
    mass: 298.88,
  },
};
