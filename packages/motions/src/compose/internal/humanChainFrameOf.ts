import { AutoMovieEngineHumanoidRestFrame } from "@automovie/engine";
import type { AutoMovieHumanoidBone, IAutoMovieRestFrame } from "@automovie/interface";

/*
 * A bone's humanoid rest frame, which reads its angles as clinical.
 */
export function humanChainFrameOf(bone: AutoMovieHumanoidBone): IAutoMovieRestFrame | undefined {
  return AutoMovieEngineHumanoidRestFrame[bone];
}
