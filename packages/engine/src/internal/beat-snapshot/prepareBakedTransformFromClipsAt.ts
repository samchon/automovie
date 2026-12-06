import type {
  IAutoMovieClip,
  IAutoMovieTransform,
} from "@automovie/interface";

import { AutoMovieEngineSequence } from "../../resolve/AutoMovieEngineSequence";
import { prepareBakedTransform } from "../film-shared/prepareBakedTransform";

export function prepareBakedTransformFromClipsAt(
  clips: readonly IAutoMovieClip[],
  node: string,
): (t: number) => IAutoMovieTransform | null {
  const objects: AutoMovieEngineSequence.ISampleClipSequence =
    AutoMovieEngineSequence.prepareSampleClipSequence(clips);
  const baked: ReturnType<typeof prepareBakedTransform> =
    prepareBakedTransform(objects.keys, node);
  return (t: number): IAutoMovieTransform | null => baked(objects.sample(t));
}
