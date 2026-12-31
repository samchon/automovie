/**
 * Each sex's read figures: Vel찼squez Mosquera, Corrales
 * Alvarez and Bespalhok Jacometo 2020, Acta Sci Anim Sci 42:e46379, p. 3,
 * Table 1, means of 55 females and 39 males, each weighed: height at the
 * withers 130.40 and 135.28 cm, thoracic perimeter 147.85 and 152.58 cm, body
 * weight 275.36 and 298.88 kg
 * (https://www.redalyc.org/journal/3031/303162575011/303162575011.pdf).
 */
export const MULE_RECIPE_MEASURES = {
  female: {
    withersHeight: 1.304,
    girth: 1.4785,
    mass: 275.36,
  },
  male: {
    withersHeight: 1.3528,
    girth: 1.5258,
    mass: 298.88,
  },
} as const;
