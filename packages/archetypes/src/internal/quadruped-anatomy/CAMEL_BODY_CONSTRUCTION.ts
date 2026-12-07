import type { ICamelBodyConstruction } from "./ICamelBodyConstruction";

/**
 * Authored rigid-bar interpretation. None of these directions is a measured
 * joint angle.
 */
export const CAMEL_BODY_CONSTRUCTION: Readonly<ICamelBodyConstruction> = {
  withersRadius: 0.055,
  pelvisRun: 0.15,
  neckRootDrop: 0.12,
  neckPitch: 55,
  headPitch: 20,
  tailLength: 0.3,
  tailPitch: 75,
  tailRadius: 0.009,
  tailDock: 0.5,
  inset: 0.2,
  forePitch: [-15, 10, 0, 0],
  hindPitch: [22, -20, 0, 0],
  barRadii: [0.045, 0.026, 0.018, 0.023],
};
