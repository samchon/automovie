import type { AutoMovieArchetypeBed } from "../../models/furniture/AutoMovieArchetypeBed";
import { FURNITURE_BOARD } from "../furniture-geometry/FURNITURE_BOARD";
import { FURNITURE_LIP } from "../furniture-geometry/FURNITURE_LIP";

/** A mattress is mostly foam: authored, against the other parts. */
const FOAM: number = 0.3;

const PLATFORM: AutoMovieArchetypeBed.IPlatformBuild = {
  frameColor: "#8a6a4a",
  mattressColor: "#e7e3da",
  headboardRise: 0.4,
  headboardThickness: 0.04,
  footRadius: 0.03,
  footInset: 0.07,
  gripInset: 0.17,
  sideBoard: FURNITURE_BOARD,
  sideBoardDrop: FURNITURE_LIP,
  leastBase: 0.05,
  baseDensity: FOAM,
  mattressDensity: FOAM,
};

/** The authored build of each kind, with the measured or ruled values named. */
export const BED_BUILD: AutoMovieArchetypeBed.IBuild = {
  single: PLATFORM,
  double: PLATFORM,
  bunk: {
    frameColor: "#c8a77a",
    mattressColor: "#e7e3da",
    post: 0.05,
    bar: 0.03,
    base: 0.03,
    // BED_MYDAL: the mattress at most 19 cm thick.
    guardMattress: 0.19,
    // 16 CFR 1513.3(a)(6): a guardrail at least 5 in (130 mm) above its mattress.
    guardRise: 0.13,
    // 16 CFR 1513.3(a)(3): at most 15 in (380 mm) left open to a bed end.
    guardGap: 0.38,
    rung: 0.03,
    rungSpacing: 0.3,
    gripSide: 0.03,
    gripEnd: 0.15,
    mattressDensity: FOAM,
  },
  crib: {
    frameColor: "#c9cdd2",
    mattressColor: "#e7e3da",
    slat: 0.02,
    bar: 0.03,
    post: 0.05,
    deck: 0.02,
    // 16 CFR 1508.4(a): slats at most 2 3/8 in (6 cm) apart.
    slatGap: 0.06,
    gripInset: 0.1,
    mattressDensity: FOAM,
  },
  hospital: {
    frameColor: "#c9cdd2",
    mattressColor: "#e7e3da",
    tyreColor: "#3a3d42",
    // BED_GOBED: the litter top's range and the 6 in (15.2 cm) casters.
    lowest: 0.368,
    highest: 0.737,
    caster: 0.152,
    casterWidth: 0.03,
    casterRoom: 0.02,
    casterTrail: 0.03,
    casterArm: 0.008,
    casterSpread: 1 / 3,
    chassis: 0.06,
    column: 0.06,
    columnPlace: 0.25,
    columnFloor: 0.05,
    columnWall: 0.009,
    columnPlay: 0.001,
    deck: 0.04,
    panel: 0.02,
    // BED_GOBED: backrest 0 to 60 degrees. Its share of the length is authored.
    backrest: 0.4,
    backrestTurn: 60,
    mattressDensity: FOAM,
  },
  gurney: {
    frameColor: "#c9cdd2",
    mattressColor: "#e7e3da",
    tyreColor: "#3a3d42",
    // BED_PRIME: the height range and "Caster diameter 8" (20 cm)".
    lowest: 0.527,
    highest: 0.864,
    caster: 0.2,
    casterWidth: 0.04,
    casterRoom: 0.02,
    casterTrail: 0.03,
    casterArm: 0.008,
    chassis: 0.06,
    column: 0.06,
    columnPlace: 0.25,
    columnFloor: 0.05,
    columnWall: 0.009,
    columnPlay: 0.001,
    deck: 0.04,
    siderail: null,
    mattressDensity: FOAM,
  },
};
