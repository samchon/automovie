import { IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieEngineMotionSampling } from "../../motion/AutoMovieEngineMotionSampling";
import { AutoMovieEngineBeat } from "../AutoMovieEngineBeat";
import type { IPerformer } from "./IPerformer";

/*
 * A performer's world root at shot time `t`: its clip has advanced `max(0, t -
 * startOffset)`, the convention the beat snapshots use.
 */
export function worldRootAt(performer: IPerformer, t: number): IAutoMovieVector3 {
  return AutoMovieEngineBeat.foldRoot(
    performer.node.transform,
    AutoMovieEngineMotionSampling.sampleRoot(
      performer.motion,
      Math.max(0, t - performer.offset),
    ),
  ).translation;
}
