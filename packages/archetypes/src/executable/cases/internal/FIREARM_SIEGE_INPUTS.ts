import { AutoMovieArchetypeUnits } from "../../../primitives/physics/AutoMovieArchetypeUnits";

/** Synthetic fixture inputs in metres, degrees and kilograms for siege engines, cannons, handguns and long guns. */
export const FIREARM_SIEGE_INPUTS = {
  siege: {
    trebuchet: {
      kind: "trebuchet",
      release: 70,
      armMass: 450,
      frameWidth: 2,
      winchRadius: 0.4,
      winchRatio: 15,
      mass: 6000,
    },
    mangonel: {
      kind: "mangonel",
      counterweight: 500,
      cocked: 0,
      release: 60,
      armMass: 60,
      frameWidth: 12 * AutoMovieArchetypeUnits.FOOT,
      winchRadius: 0.4,
      winchRatio: 15,
      mass: 450,
    },
  },
  cannon: {
    fieldGun: {
      kind: "fieldGun",
      recoil: 1.6,
    },
    navalGun: {
      kind: "navalGun",
      frontWheelDiameter: 19 * AutoMovieArchetypeUnits.INCH,
      wheelDiameter: 16 * AutoMovieArchetypeUnits.INCH,
      recoil: 9 * AutoMovieArchetypeUnits.FOOT,
    },
    mortar: {
      kind: "mortar",
    },
    swivelGun: {
      kind: "swivelGun",
      length: 1,
      mass: 45,
    },
  },
  handgun: {
    fullSize: {
      frame: "fullSize",
      model: "g17",
      triggerTravel: 0.0125,
      gripDepth: 0.052,
    },
    compact: {
      frame: "compact",
      model: "g19",
      triggerTravel: 0.0125,
      gripDepth: 0.05,
    },
    revolver: {
      frame: "revolver",
      model: "saa75",
      triggerTravel: 0.0125,
      gripDepth: 0.05,
    },
    flintlock: {
      frame: "flintlock",
      model: "lightDragoon",
      triggerReach: 0.072,
      triggerTravel: 0.0125,
      gripDepth: 0.05,
      mass: 1.16,
      ball: 0.0135,
    },
  },
  longGun: {
    carbine: {
      kind: "carbine",
      lengthOfPull: 0.28,
      sightHeight: 2.6 * AutoMovieArchetypeUnits.INCH,
    },
    shotgun: {
      kind: "shotgun",
      travel: 0.09,
      sightHeight: 0.02,
      mass: 3.18,
    },
    musket: {
      kind: "musket",
      lengthOfPull: 0.34,
      sightHeight: 0.02,
      mass: 4.54,
      ball: 0.689 * AutoMovieArchetypeUnits.INCH,
    },
    rifle: {
      kind: "rifle",
      model: "kar98k",
      lengthOfPull: 0.33,
      sightHeight: 0.02,
    },
    leverAction: {
      kind: "leverAction",
      sightHeight: 0.02,
    },
  },
} as const;
