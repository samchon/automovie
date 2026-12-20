import type { AutoMovieCompiler } from "@automovie/compiler";

import { capturePerformance } from "../capturePerformance";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import { featureSites } from "./prepareMotionFeaturePoint";

/** The caller keeps the compiler open through the last displayed sample. */
export function playMotionFeatureCase(
  compiler: AutoMovieCompiler,
  feature: IMotionFeatureCase,
  stage = stageMotionFeatureCase(feature),
): ReturnType<AutoMovieCompiler["motion"]["prepare"]> {
  const { source } = stage;
  const ids = source.performers.map(({ id }) => id);
  return compiler.motion.prepare(source, {
    shapes: ids, keypoints: ids, polygon: ids,
    ...(feature.promises.some((promise) => promise.type === "refuse") ? {} : { mass: ids }),
    frames: featureSites(feature.promises, ids[0]!),
  });
}

/** The same actor declarations supply playback and capture products. */
export function stageMotionFeatureCase({ promises: _promises, solids: _solids, ...stage }: IMotionFeatureCase) {
  return capturePerformance(stage);
}
