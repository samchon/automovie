import type {
  IAutoMovieMotionHumanEnsemble,
  IAutoMovieMotionSpacingPace,
} from "@automovie/interface";

import { HUMAN_ATTRIBUTE_EFFECTS } from "../ensemble/HUMAN_ATTRIBUTE_EFFECTS";

/**
 * State how fast a group's members want to go.
 *
 * Pedestrians' desired speeds spread by 0.26 m/s about 1.34 m/s (Helbing and
 * Molnar 1995). The least share, one half, is provisional.
 */
export function declareGroupPace(
  ensemble: IAutoMovieMotionHumanEnsemble.IEnsemble,
  gait: IAutoMovieMotionSpacingPace["gait"],
): IAutoMovieMotionSpacingPace {
  return {
    gait,
    spread: { deviation: 0.26, mean: 1.34, least: 0.5 },
    effects: HUMAN_ATTRIBUTE_EFFECTS,
    seed: ensemble.input.seed,
  };
}
