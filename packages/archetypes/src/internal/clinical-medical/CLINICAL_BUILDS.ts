import type { AutoMovieArchetypeClinicalMedical } from "../../models/props/equipment/AutoMovieArchetypeClinicalMedical";

/** The builds of the equipment. All of it is authored: none was measured. */
export const CLINICAL_BUILDS: AutoMovieArchetypeClinicalMedical.IBuilds = {
  stethoscope: {
    chest: { neck: 0.56, bell: 0.76, cup: 0.66 },
    yoke: { width: 2.2, length: 1.5 },
    bow: { out: 0.62, back: 0.55 },
  },
  syringe: {
    wall: 0.075,
    plate: 0.15,
    hub: { width: 0.3, length: 0.5 },
    rest: 0.9,
    marks: [-0.2, -0.05, 0.1, 0.25, 0.4],
  },
  needleCap: { width: 0.45, bore: 0.34, end: 0.05 },
  medicalThermometer: {
    cover: 0.2,
    window: { along: 0.1, length: 0.3, width: 0.6 },
    key: -0.25,
    nose: 0.08,
  },
  bandageRoll: { under: 0.15 },
  stretcher: { spreaders: 0.475, sleeve: 0.9, bar: 0.6, foot: 0.7, grip: 1.3 },
};
