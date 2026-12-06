import type {
  IAutoMovieClip,
  IAutoMovieTransform,
} from "@automovie/interface";

import { prepareBakedTransform } from "../film-shared/prepareBakedTransform";
import { ISampleClipSequence } from "../keyframes/clip-playback/ISampleClipSequence";
import { prepareSampleClipSequence } from "../keyframes/clip-playback/prepareSampleClipSequence";

export function prepareBakedTransformFromClipsAt(
  clips: readonly IAutoMovieClip[],
  node: string,
): (t: number) => IAutoMovieTransform | null {
  const objects: ISampleClipSequence =
    prepareSampleClipSequence(clips);
  const baked: ReturnType<typeof prepareBakedTransform> =
    prepareBakedTransform(objects.keys, node);
  return (t: number): IAutoMovieTransform | null => baked(objects.sample(t));
}
