import { AutoMovieEngineRandom } from "@automovie/engine";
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
  return AutoMovieEngineRandom.createRandom(
    AutoMovieEngineRandom.deriveSeed(
      ensemble.input.seed,
      member.subject,
      "applause",
      decision,
    ),
  );
}
