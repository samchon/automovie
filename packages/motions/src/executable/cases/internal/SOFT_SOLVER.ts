import type { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";

/**
 * Authored cloth solver of the feature cases, as the textile template's tests
 * state it, with steps for the longest of these films.
 */
export const SOFT_SOLVER: AutoMovieMotionHumanObject.ITextile["solver"] = {
  fixedStepDuration: 1 / 480,
  referenceSpeed: 0.6,
  maxSteps: 8000,
  gravity: { x: 0, y: -9.80665, z: 0 },
  drag: 0.3,
  iterations: 4,
  stiffness: { structural: 1, shear: 0.8, bend: 0.2 },
  compliance: { structural: 0.000001, shear: 0.00002, bend: 0.0005 },
};
