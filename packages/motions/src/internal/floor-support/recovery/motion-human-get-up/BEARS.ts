import type { IAutoMovieMotionHumanBase } from "@automovie/interface";

import type { Bearing } from "./Bearing";

/**
 * What each stance bears on (VanSant 1988's regions): the seat, the heels and
 * both hands pushing while sitting up, the feet in the squat and standing, the
 * front lying prone, the hands, knees and toes on the hands and knees, and the
 * trailing knee with both feet in the half kneel.
 */
export const BEARS: Readonly<
  Record<
    Exclude<IAutoMovieMotionHumanBase.RiseStage, "palmsDown">,
    readonly Bearing[]
  >
> = {
  sit: ["seat", "leftFoot", "rightFoot", "leftHand", "rightHand"],
  squat: ["leftFoot", "rightFoot"],
  prone: ["front"],
  quadruped: [
    "leftHand",
    "rightHand",
    "leftKnee",
    "rightKnee",
    "leftFoot",
    "rightFoot",
  ],
  halfKneel: ["trail", "leftFoot", "rightFoot"],
  stood: ["leftFoot", "rightFoot"],
};
