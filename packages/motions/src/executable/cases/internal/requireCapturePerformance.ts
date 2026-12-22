import type { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMoviePerformanceReader } from "@automovie/interface";

import { capturePerformance } from "../capturePerformance";
import { requireValue } from "../requireValue";

/** Require complete choreography through the compiler before measuring a capture's display. */
export function requireCapturePerformance(
  compiler: AutoMovieCompiler,
  stage: capturePerformance.IStage,
  request?: IAutoMoviePerformanceReader.IRequest,
): IAutoMoviePerformanceReader {
  const { source, bodies } = capturePerformance(stage);
  const ids = [...bodies.keys()];
  return requireValue(compiler.motion.author.prepare(source, request ?? {
    shapes: ids,
    keypoints: ids,
    polygon: ids,
  }));
}
