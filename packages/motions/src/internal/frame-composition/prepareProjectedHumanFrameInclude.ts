import { AutoMovieCoreBoneIndex } from "@automovie/core";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
} from "@automovie/interface";

export function prepareProjectedHumanFrameInclude(
  body: IAutoMovieMotionHumanBody,
  set: Set<AutoMovieHumanoidBone>,
  bone: AutoMovieHumanoidBone,
): void {
  for (
    let at: AutoMovieHumanoidBone | null | undefined = bone;
    at !== null && at !== undefined && !set.has(at);
    at = body.bones[AutoMovieCoreBoneIndex[at]]?.parent
  )
    set.add(at);
}
