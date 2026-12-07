import type { IDeerBodyConstruction } from "./IDeerBodyConstruction";

/**
 * Authored construction parameters for an unmeasured standing soft-tissue
 * proxy; coat colors are authored too.
 */
export const DEER_BODY_CONSTRUCTION: Readonly<IDeerBodyConstruction> = {
  withersRadius: 0.045,
  distalLength: 0.11,
  pelvisRun: 0.15,
  neckLength: 0.34,
  neckRadius: 0.06,
  neckRootDrop: 0.1,
  neckPitch: 45,
  headPitch: 35,
  tailLength: 0.1,
  tailPitch: 55,
  tailRadius: 0.009,
  tailDock: 0.5,
  inset: 0.2,
  forePitch: [-25, 10, 0, 0],
  hindPitch: [35, -35, 0, 0],
  barRadii: [0.035, 0.022, 0.014, 0.019],
};
