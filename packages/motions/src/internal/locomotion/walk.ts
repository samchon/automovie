import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanWalkParams,
} from "@automovie/interface";

import { WALK_YIELDS } from "../../compose/locomotion/WALK_YIELDS";
import { planWalk } from "../../compose/locomotion/planWalk";
import { walkCuts } from "../../compose/locomotion/walkCuts";

/* The base law for the named walk rows. */
export const walk: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanWalkParams> =
  {
    name: "walk",
    interrupts: walkCuts,
    yields: WALK_YIELDS,
    plan: planWalk,
  };
