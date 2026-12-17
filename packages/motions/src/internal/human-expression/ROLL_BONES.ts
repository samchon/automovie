import type { AutoMovieHumanoidBone } from "@automovie/interface";

import type { AutoMovieMotionHumanExpression } from "../../templates/everyday/tasks/AutoMovieMotionHumanExpression";

/** Joints the pinned self-action roles take through their orbits. */
export const ROLL_BONES: Readonly<
  Record<
    AutoMovieMotionHumanExpression.IRoll["kind"],
    readonly AutoMovieHumanoidBone[]
  >
> = {
  neckRoll: ["neck"],
  shoulderRoll: ["leftShoulder", "rightShoulder"],
};
