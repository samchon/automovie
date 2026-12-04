import type {
  IAutoMovieMotionHumanRun,
  IAutoMovieMotionHumanWalkGait,
} from "@automovie/interface";

import { RUN_CADENCE_BASE } from "../../compose/locomotion/RUN_CADENCE_BASE";
import { RUN_CADENCE_PER_FROUDE } from "../../compose/locomotion/RUN_CADENCE_PER_FROUDE";
import { RUN_ELBOW } from "../../compose/locomotion/RUN_ELBOW";
import { RUN_ELBOW_SWING } from "../../compose/locomotion/RUN_ELBOW_SWING";
import { RUN_FOREFOOT } from "../../compose/locomotion/RUN_FOREFOOT";

/*
 * Each pace's running gait: Froude number and duty factor from the sources
 * above; swing lift (hip heights), shoulder swing (degrees) and trunk lean
 * (degrees) provisional.
 */
export const RUN_GAITS: Readonly<
  Record<
    NonNullable<IAutoMovieMotionHumanRun.IParams["pace"]>,
    IAutoMovieMotionHumanWalkGait
  >
> = {
  jog: gait(0.6, 0.4, 0.15, 25, 5),
  run: gait(1.3, 0.35, 0.25, 35, 8),
  sprint: gait(5, 0.25, 0.35, 50, 12),
};

/*
 * A running gait from its Froude number, duty factor, swing lift, shoulder
 * swing and trunk lean.
 */
function gait(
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
