import type { AutoMovieArchetypeClinicalMedical } from "../../../../templates/props/AutoMovieArchetypeClinicalMedical";

export const CLINICAL_MEDICAL_REFERENCE = {
  stethoscope: {
    chestDiameter: 0.046,
    chestThickness: 0.02,
    tubeDiameter: 0.01,
    stemLength: 0.5,
    armLength: 0.25,
    earSpread: 0.14,
    earDiameter: 0.014,
    mass: 0.15,
  },
  syringe: {
    barrelLength: 0.07,
    barrelDiameter: 0.016,
    flangeDiameter: 0.03,
    needleLength: 0.025,
    needleDiameter: 0.0008,
    stroke: 0.05,
    mass: 0.011,
  },
  needleCap: {
    barrelDiameter: 0.016,
    needleLength: 0.025,
    capLength: 0.036,
    mass: 0.001,
  },
  medicalThermometer: {
    length: 0.11,
    width: 0.018,
    thickness: 0.011,
    probeLength: 0.025,
    probeDiameter: 0.003,
    buttonSize: 0.008,
    travel: 0.0008,
    mass: 0.015,
  },
  bandageRoll: {
    diameter: 0.06,
    coreDiameter: 0.012,
    width: 0.075,
    tailLength: 0.08,
    tailThickness: 0.001,
    mass: 0.04,
  },
  stretcher: {
    length: 1.9,
    width: 0.55,
    poleDiameter: 0.035,
    handleLength: 0.18,
    thickness: 0.006,
    footHeight: 0.08,
    mass: 7,
  },
} as const satisfies Readonly<
  Record<AutoMovieArchetypeClinicalMedical.Kind, Readonly<Partial<Record<AutoMovieArchetypeClinicalMedical.Dimension, number>>>>
>;
