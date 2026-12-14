import type {
  AutoMovieHumanoidBone,
  IAutoMovieSkeleton,
  IAutoMovieTransform,
} from "@automovie/interface";

import { skeletonRestFrames } from "./skeletonRestFrames";

/** Measure the joint span in metres from rest frames. An empty skeleton spans zero. */
export function skeletonRestHeight(skeleton: IAutoMovieSkeleton): number {
  if (skeleton.bones.length === 0) return 0;
  const frames: ReadonlyMap<
    AutoMovieHumanoidBone,
    Pick<IAutoMovieTransform, "translation" | "rotation">
  > = skeletonRestFrames(skeleton);
  let min: number = Infinity;
  let max: number = -Infinity;
  for (const frame of frames.values()) {
    const y: number = frame.translation.y;
    if (y < min) min = y;
    if (y > max) max = y;
  }
  return max - min;
}
