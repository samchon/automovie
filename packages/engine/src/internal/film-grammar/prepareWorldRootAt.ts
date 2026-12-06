import { IAutoMovieVector3 } from "@automovie/interface";

import { foldRoot } from "../beat-snapshot/foldRoot";
import type { IPerformer } from "./IPerformer";
import { prepareSampleRoot } from "../keyframes/motionSampling";

/**
 * Prepare a performer's world root at shot time `t`: its clip has advanced `max(0, t -
 * startOffset)`, the convention the beat snapshots use.
 */
export function prepareWorldRootAt(
  performer: IPerformer,
): (t: number) => IAutoMovieVector3 {
  const rootAt: ReturnType<typeof prepareSampleRoot> =
    prepareSampleRoot(performer.motion);
  return (t: number): IAutoMovieVector3 =>
    foldRoot(
      performer.node.transform,
      rootAt(Math.max(0, t - performer.offset)),
    ).translation;
}
