import type { AutoMovieArchetypeBarHospitality } from "../../models/props/household/AutoMovieArchetypeBarHospitality";

const TAMPER: AutoMovieArchetypeBarHospitality.ITamperBuild = {
  tamperFaceColor: "#d8d8da",
  tamperKnobColor: "#24272c",
  tamperFace: 0.25,
  tamperKnob: [
    [0, 0.4],
    [0.35, 0.35],
    [0.75, 0.6],
    [0.92, 0.55],
    [1, 0.3],
  ],
};

/** The authored build of each kind, not a measured one. */
export const BAR_HOSPITALITY_BUILD: AutoMovieArchetypeBarHospitality.IBuild = {
  cocktailShaker: {
    color: "#c9ccd0",
    shoulderTurn: 0.25,
    holeRows: [-0.5, 0, 0.5],
    hole: 0.13,
  },
  shakerCap: { color: "#c9ccd0", straight: 0.8, crown: 0.75 },
  espressoMachine: {
    bodyColor: "#b9bec4",
    darkColor: "#24272c",
    brightColor: "#d8d8da",
    filterColor: "#8a8d91",
    buttonColor: "#e05a3a",
    ...TAMPER,
    portafilterTurn: 45,
    wandSwing: 60,
    cupRoom: 0.07,
    gripStart: 1.3,
    cupOuter: 0.9,
    cupInner: 0.78,
    cupHeight: 0.65,
    basketFoot: { wide: 0.8, high: 0.12 },
    portafilterNeck: { thick: 0.4, from: 0.85 },
    spoutPlace: 0.4,
    spoutLength: 0.25,
    spoutRadius: 0.1,
    trayWidth: 0.8,
    gridHeight: 0.3,
    slots: [-0.42, -0.3, -0.18, -0.06, 0.06, 0.18, 0.3, 0.42],
    slotWidth: 0.06,
    slotLength: 0.8,
    wandPlace: 0.35,
    wandBend: 0.25,
    wandBall: 1.5,
  },
  tamper: TAMPER,
};
