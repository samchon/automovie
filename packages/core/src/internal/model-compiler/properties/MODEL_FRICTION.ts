import type { IAutoMovieModelFriction } from "@automovie/interface";

/** The College Physics textbook's table of measured pairs. */
const OPENSTAX: string =
  "OpenStax, College Physics 2e (2022), Table 5.1, Coefficients of Static and Kinetic Friction (https://openstax.org/books/college-physics-2e/pages/5-1-friction)";

/** The Physics Hypertextbook's table, each row with its primary source. */
const ELERT: string =
  "G. Elert, The Physics Hypertextbook, Friction, coefficient table (https://physics.info/friction/)";

/** Measured friction by its two materials, sorted and joined by `/`. */
export const MODEL_FRICTION: Readonly<Record<string, IAutoMovieModelFriction>> =
  Object.freeze({
    "concrete/felt": {
      static: 0.65,
      kinetic: [0.61, 0.65],
      source:
        "ITF Approved Tennis Balls, Classified Court Surfaces & Recognised Courts: Court Pace Rating = 100(1 - mu) + 150(0.81 - e), Category 3 (medium) 35 to 39, so a tennis ball's felt sliding on a medium hard court has mu 0.61 to 0.65 at the reference e = 0.81. The rating measures sliding during the bounce; no static value is published, so the static coefficient is the largest sliding value, 0.65, the least a static coefficient can be since it is never below the kinetic one (provisional).",
    },
    "concrete/rubber": {
      static: 1,
      kinetic: 0.7,
      source: `${OPENSTAX}: rubber on dry concrete`,
    },
    "wood/wood": {
      static: 0.5,
      kinetic: 0.3,
      source: `${OPENSTAX}: wood on wood`,
    },
    "steel/wood": {
      static: 0.5,
      kinetic: 0.3,
      source: `${OPENSTAX}: metal on wood`,
    },
    "steel/steel": {
      static: 0.6,
      kinetic: 0.3,
      source: `${OPENSTAX}: steel on steel, dry`,
    },
    "steel/teflon": {
      static: 0.04,
      kinetic: 0.04,
      source: `${OPENSTAX}: Teflon on steel`,
    },
    "sole/wood": {
      static: 0.9,
      kinetic: 0.7,
      source: `${OPENSTAX}: shoes on wood`,
    },
    "ice/sole": {
      static: 0.1,
      kinetic: 0.05,
      source: `${OPENSTAX}: shoes on ice`,
    },
    "ice/ice": {
      static: 0.1,
      kinetic: 0.03,
      source: `${OPENSTAX}: ice on ice`,
    },
    "ice/steel": {
      static: 0.04,
      kinetic: 0.02,
      source: `${OPENSTAX}: steel on ice`,
    },
    "asphalt/rubber": {
      static: [0.84, 0.98],
      kinetic: 0.72,
      source: `${ELERT}: car tyre on asphalt, after the American Journal of Physics (https://doi.org/10.1119/1.1321812)`,
    },
    "concrete/hoof": {
      static: 0.48,
      kinetic: 0.47,
      source: `${ELERT}: horseshoe on concrete (https://doi.org/10.1017/S1478061506617234)`,
    },
    "asphalt/hoof": {
      static: 0.44,
      kinetic: 0.42,
      source: `${ELERT}: horseshoe on asphalt (https://doi.org/10.1017/S1478061506617234)`,
    },
    "hoof/stone": {
      static: 0.42,
      kinetic: 0.38,
      source: `${ELERT}: horseshoe on cobblestone (https://doi.org/10.1017/S1478061506617234)`,
    },
    "hoof/rubber": {
      static: 0.68,
      kinetic: 0.67,
      source: `${ELERT}: horseshoe on rubber (https://doi.org/10.1017/S1478061506617234)`,
    },
    "steel/stone": {
      static: [0.3, 0.7],
      kinetic: null,
      source: `${ELERT}: iron on stone, after the Handbook of Chemistry and Physics, 8th edition (1920)`,
    },
    "brick/wood": {
      static: 0.6,
      kinetic: null,
      source: `${ELERT}: wood on brick, after the Handbook of Chemistry and Physics, 8th edition (1920)`,
    },
    "stone/wood": {
      static: 0.4,
      kinetic: null,
      source: `${ELERT}: wood on stone, after W. J. M. Rankine, A Manual of Applied Mechanics (1858)`,
    },
    "leather/steel": {
      static: 0.56,
      kinetic: null,
      source: `${ELERT}: leather on metals, after the Handbook of Chemistry and Physics, 8th edition (1920)`,
    },
    "concrete/wood": {
      static: [0.61, 0.88],
      kinetic: null,
      source:
        "Araki, Lee, Endo, Yoshida and Uetani 2009, AIJ Journal of Technology and Design 15(30):405-409, case D, eq. (4): hinoki on an untreated concrete block, 0.88 at the first loading and 0.61 at the second (https://www.jstage.jst.go.jp/article/aijt/15/30/15_30_405/_pdf/-char/ja)",
    },
    "concrete/steel": {
      static: 0.52,
      kinetic: 0.46,
      source:
        "static: Ikenaga et al. 2008, Proceedings of the 14th World Conference on Earthquake Engineering, section 2.2, mill-scale steel on non-shrink mortar, with Rabbat and Russell 1985 (ASCE Journal of Structural Engineering 111(3):505, read at its abstract only, 0.57 to 0.70) as corroboration; kinetic: Gomez, Kanvinde and Deierlein 2011, AISC Engineering Journal Q4, Table 1, sliding after the bond breaks (https://ej.aisc.org/index.php/engj/article/download/1021/1020). Both primaries measure steel on grout or mortar, not on bare concrete",
    },
    "concrete/stone": {
      static: 0.57,
      kinetic: 0.53,
      source:
        "Badika et al. 2022, Applied Sciences 12:5643 (https://doi.org/10.3390/app12115643), p. 6: a smooth saw-cut granite-concrete interface, peak friction angle 29.7 degrees and residual 27.9 degrees, their tangents, bonding negligible per the authors. It is a cast interface tested in direct shear at 0.5 to 1.5 MPa normal stress, not a loose stone on a slab; a stone resting under its own weight sees far lower stress, so the row is the best measured analogue, not an exact match",
    },
    "leather/wood": {
      static: [0.27, 0.38],
      kinetic: null,
      source: `${ELERT}: leather on wood, after the Handbook of Chemistry and Physics, 8th edition (1920)`,
    },
  });
