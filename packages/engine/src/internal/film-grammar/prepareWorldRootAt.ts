import { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieEngineMotionSampling } from "../../motion/AutoMovieEngineMotionSampling";
import { AutoMovieEngineBeat } from "../../film/AutoMovieEngineBeat";
import type { IPerformer } from "./IPerformer";

/**
 * Prepare a performer's world root at shot time `t`: its clip has advanced `max(0, t -
 * startOffset)`, the convention the beat snapshots use.
 */
export function prepareWorldRootAt(
  performer: IPerformer,
): (t: number) => IAutoMovieVector3 {
  const rootAt: ReturnType<typeof AutoMovieEngineMotionSampling.prepareSampleRoot> =
    AutoMovieEngineMotionSampling.prepareSampleRoot(performer.motion);
  return (t: number): IAutoMovieVector3 =>
    AutoMovieEngineBeat.foldRoot(
      performer.node.transform,
      rootAt(Math.max(0, t - performer.offset)),
    ).translation;
}
