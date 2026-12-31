import type { AutoMovieArchetypeClinicalMedical } from "../../../../../templates/props/AutoMovieArchetypeClinicalMedical";

/** The builds of the equipment. The sizes are estimates that an author can state over. */
export const CLINICAL_BUILDS: AutoMovieArchetypeClinicalMedical.IBuilds = {
  stethoscope: {
    chest: {
      neck: 0.56,
      stem: 0.25,
      bell: 0.76,
      cup: 0.66,
      diaphragm: 0.94,
      heights: { disc: 0.05, rim: 0.3, waist: [0.45, 0.75], bell: 1 },
    },
    earTube: 0.7,
    chestStem: 0.6,
    spring: 0.4,
    yoke: { width: 2.2, length: 1.5, bevel: 0.2, arms: 0.6 },
    bow: { out: 0.62, back: 0.55 },
    drape: 0.8,
  },
  syringe: {
    wall: 0.075,
    plate: 0.15,
    shoulder: { rim: 0.05, length: 0.15, width: 0.25 },
    hub: { width: 0.3, length: 0.5 },
    rod: { width: 0.75, web: 0.09 },
    rest: 0.9,
    line: 0.008,
    clear: 0.01,
    marks: [-0.2, -0.05, 0.1, 0.25, 0.4],
  },
  needleCap: { width: 0.45, bore: 0.34, end: 0.05 },
  medicalThermometer: {
    cover: 0.2,
    plate: { length: 0.97, width: 0.82, corner: 0.2 },
    bevel: 0.15,
    window: { along: 0.1, length: 0.3, width: 0.6, corner: 0.05 },
    screen: { fill: 0.97, thickness: 0.05 },
    key: -0.25,
    keyhole: 1.12,
    nose: { length: 0.08, root: 0.76, tip: 1.3 },
    axis: 0.42,
    grip: { along: -0.2, length: 0.3 },
  },
  bandageRoll: { under: 0.15 },
  stretcher: {
    spreaders: 0.475,
    sleeve: 0.9,
    bar: 0.6,
    foot: 0.7,
    grip: 1.3,
    gripLength: 0.8,
  },
};
