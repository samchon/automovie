import type { IAutoMovieClipShapeFault, IAutoMovieTrack } from "@automovie/interface";

import { AutoMovieEngineMotionValidation } from "../../../validation/AutoMovieEngineMotionValidation";

/**
 * One track's keyframe payload, read through the shared contract. The sampler
 * throws its FIRST fault: reaching an unreadable track means every gate in
 * front of this one let it through, which is an engine defect rather than an
 * authoring one, and one sentence is what a stack trace can carry (#1353).
 */
export function validateTrackShape(
  track: IAutoMovieTrack,
  key: string,
  duration: number,
): void {
  const fault: IAutoMovieClipShapeFault | undefined =
    AutoMovieEngineMotionValidation.clipTrackShapeFaults(track, duration)[0];
  if (fault !== undefined) throw new Error(`track "${key}" ${fault.message}`);
}
