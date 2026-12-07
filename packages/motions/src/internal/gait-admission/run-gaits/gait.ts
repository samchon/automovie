import type { IAutoMovieMotionHumanWalkGait } from "@automovie/interface";

import { RUN_CADENCE_BASE } from "../../locomotion/RUN_CADENCE_BASE";
import { RUN_CADENCE_PER_FROUDE } from "../../locomotion/RUN_CADENCE_PER_FROUDE";
import { RUN_ELBOW } from "../../locomotion/RUN_ELBOW";
import { RUN_ELBOW_SWING } from "../../locomotion/RUN_ELBOW_SWING";
import { RUN_FOREFOOT } from "../../locomotion/RUN_FOREFOOT";

/**
 * A running gait from its Froude number, duty factor, swing lift, shoulder
 * swing and trunk lean.
 */
export function gait(
  froude: number,
  duty: number,
  lift: number,
  shoulder: number,
  lean: number,
): IAutoMovieMotionHumanWalkGait {
  return {
    froude,
    step: (fr: number): number =>
      Math.sqrt(fr) /
      (RUN_CADENCE_BASE + RUN_CADENCE_PER_FROUDE * fr),
    swing: 2 * (1 - duty),
    heels: RUN_FOREFOOT,
    lift,
    arms: { shoulder, elbow: RUN_ELBOW, swing: RUN_ELBOW_SWING },
    lean,
  };
}
