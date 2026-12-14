import { AutoMovieCoreRandom } from "@automovie/core";
import type {
  IAutoMovieMotionHumanEnsemble,
  IAutoMovieRandom,
} from "@automovie/interface";

/** Independent applause draws, keyed by member and decision. */
export function applauseDraw(
  ensemble: IAutoMovieMotionHumanEnsemble.IEnsemble,
  member: IAutoMovieMotionHumanEnsemble.IMember,
  decision: "join" | "solo",
): IAutoMovieRandom {
  return AutoMovieCoreRandom.createRandom(
    AutoMovieCoreRandom.deriveSeed(
      ensemble.input.seed,
      member.subject,
      "applause",
      decision,
    ),
  );
}
