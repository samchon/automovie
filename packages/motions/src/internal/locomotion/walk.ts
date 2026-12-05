import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanWalkParams,
} from "@automovie/interface";

import { WALK_YIELDS } from "./WALK_YIELDS";
import { planWalk } from "../gait-admission/planWalk";
import { walkCuts } from "./walkCuts";

/** The base law for the named walk rows. */
export const walk: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanWalkParams> =
  {
    name: "walk",
    interrupts: walkCuts,
    yields: WALK_YIELDS,
    plan: planWalk,
  };
