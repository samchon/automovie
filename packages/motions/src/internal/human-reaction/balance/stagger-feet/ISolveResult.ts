import type { AutoMovieHumanSide, IAutoMovieMotionHumanWalkFoot } from "@automovie/interface";
import type { IWalkFootEnd } from "../../../../compose/locomotion/IWalkFootEnd";
import type { IWalkReachGround } from "../../../../compose/locomotion/IWalkReachGround";
import type { ISolveTrunk } from "./ISolveTrunk";

/**
 * The record of `ISolveResult`'s site.
 */
export type ISolveResult = {
  feet: Record<AutoMovieHumanSide, IAutoMovieMotionHumanWalkFoot.IScheduled>;
  settled: IWalkReachGround;
  stances: Record<AutoMovieHumanSide, ReturnType<IWalkReachGround["stances"]["left"]>>;
  reached: Record<AutoMovieHumanSide, IWalkFootEnd>;
  trunk: ISolveTrunk;
  ease: number;
};
