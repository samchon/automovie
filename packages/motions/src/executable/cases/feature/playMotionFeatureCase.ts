import type { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieHumanInput } from "@automovie/interface";

import { captureBodies, capturePerformance } from "../capturePerformance";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import { featureSites } from "./prepareMotionFeaturePoint";

/** The caller keeps the compiler open through the last displayed sample. */
export function playMotionFeatureCase(
  compiler: AutoMovieCompiler,
  feature: IMotionFeatureCase,
  bodies: readonly IAutoMovieHumanInput[] = captureBodies(feature),
): ReturnType<AutoMovieCompiler["motion"]["prepare"]> {
  const { promises, solids: _solids, ...stage } = feature;
  const source = capturePerformance(stage, bodies);
  const ids = source.performers.map(({ id }) => id);
  return compiler.motion.prepare(source, {
    shapes: ids, keypoints: ids, polygon: ids, frames: featureSites(promises, ids[0]!),
  });
}
