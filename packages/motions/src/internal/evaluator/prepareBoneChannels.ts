import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  AutoMovieMotionHumanChannel,
  IAutoMovieMotionHumanBody,
} from "@automovie/interface";

import { boneDependencies } from "./boneDependencies";

/** Project the displayed action and its overlays onto the requested rig paths. */
export function prepareBoneChannels(
  body: IAutoMovieMotionHumanBody,
  requested?: readonly AutoMovieHumanoidBone[],
): readonly AutoMovieMotionHumanChannel[] | undefined {
  if (requested === undefined) return undefined;
  const channels: Set<AutoMovieMotionHumanChannel> = new Set(["root"]);
  for (const bone of requested) {
    if (body.bones[AutoMovieEngineBoneIndex[bone]] === undefined) continue;
    for (const channel of boneDependencies(body, bone)) channels.add(channel);
  }
  return [...channels];
}
