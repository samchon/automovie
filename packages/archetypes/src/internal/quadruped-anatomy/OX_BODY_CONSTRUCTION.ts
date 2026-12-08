import type { IOxBodyConstruction } from "./IOxBodyConstruction";

/**
 * Authored coarse controls, not measurements or anatomical limits. Colors are
 * likewise authored.
 */
export const OX_BODY_CONSTRUCTION: Readonly<IOxBodyConstruction> = {
  withersRadius: 0.05,
  distalLength: 0.1,
  pelvisRun: 0.15,
  neckRootDrop: 0.09,
  neckRadius: 0.65,
  neckPitch: 10,
  headPitch: 50,
  tailPitch: 85,
  tailRadius: 0.012,
  tailDock: 0.5,
  inset: 0.2,
  forePitch: [-30, 10, 0, 0],
  hindPitch: [40, -40, 0, 0],
  barRadii: [0.055, 0.033, 0.025, 0.03],
};
