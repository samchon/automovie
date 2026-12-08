import type { AutoMovieHumanoidBone } from "@automovie/interface";

/*
 * A jump's time in the air: the shape it holds between take-off and touchdown,
 * the knee hint its legs bend toward, and the turns it asks the performance's
 * flight pass for, with the hook that hands the rotation back
 * (`IHumanActionPlan.airborne`). Authored turns use that pass's staged default;
 * explicit physical mode instead solves angular momentum on the composed shape.
 * This declaration and handback own neither policy nor a conservation verdict.
 */

/**
 * Clinical coordinates varied by this free-flight law. All others are copied
 * from the achieved takeoff pose.
 */
export const JUMP_AIRBORNE_TRACKS: readonly AutoMovieHumanoidBone[] =
  Object.freeze([
    "leftUpperArm",
    "rightUpperArm",
    "leftLowerArm",
    "rightLowerArm",
    "leftUpperLeg",
    "rightUpperLeg",
    "leftLowerLeg",
    "rightLowerLeg",
    "leftFoot",
    "rightFoot",
    "leftToes",
    "rightToes",
  ] as const);
