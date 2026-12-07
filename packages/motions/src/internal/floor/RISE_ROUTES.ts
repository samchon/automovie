import type { IAutoMovieMotionHumanGetUp } from "@automovie/interface";

import type { IRiseStage } from "./IRiseStage";
import { ROTATION_STAGE } from "./ROTATION_STAGE";
import { SYMMETRIC_STAGE } from "./SYMMETRIC_STAGE";
import { riseStage } from "./riseStage";

/** The two routes from the back, including the roll before a prone rise. */
export const RISE_ROUTES: Readonly<
  Record<IAutoMovieMotionHumanGetUp.Pattern, readonly IRiseStage[]>
> = {
  symmetric: [
    riseStage("sit", "seated", SYMMETRIC_STAGE),
    riseStage("squat", "squatting", SYMMETRIC_STAGE),
    riseStage("stood", "standing", SYMMETRIC_STAGE),
  ],
  rotation: [
    riseStage("prone", "prone", ROTATION_STAGE),
    riseStage("palmsDown", "palmsDown", ROTATION_STAGE / 2),
    riseStage("quadruped", "handsAndKnees", ROTATION_STAGE / 2),
    riseStage("halfKneel", "halfKneeling", ROTATION_STAGE),
    riseStage("stood", "standing", ROTATION_STAGE),
  ],
};
