import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanApproach,
} from "@automovie/interface";

import { WALK_YIELDS } from "../../locomotion/WALK_YIELDS";
import { planWalkApproach } from "../../locomotion/planWalkApproach";
import { walkCuts } from "../../locomotion/walkCuts";
import { name } from "./approach/name";

/** The approach law: a walk to a chest-relative station, cut and yielding as a walk. */
export const approach: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanApproach.IParams> =
  {
    name,
    interrupts: walkCuts,
    yields: WALK_YIELDS,
    plan: planWalkApproach,
  };
