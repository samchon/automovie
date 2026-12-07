import { AutoMovieEngineBoneIndex } from "@automovie/engine";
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
    at = body.bones[AutoMovieEngineBoneIndex[at]]?.parent
  )
    set.add(at);
}
