import type { AutoMovieHumanSide } from "@automovie/interface";

import type { IWalkFootEnd } from "./IWalkFootEnd";
import type { IWalkLocomoteGroundScheduledFeet as Feet } from "../../internal/walking-terrain/IWalkLocomoteGroundScheduledFeet";
import { type IWalkReachGround } from "./IWalkReachGround";
import type { WalkLocomoteGroundHips as Hips } from "../../internal/walking-terrain/WalkLocomoteGroundHips";

/*
 * The settled pelvis of a walk.
 */
export interface IWalkLocomoteGroundGround {
  /*
   * Settle the pelvis at a second.
   * Parameter t: Action seconds.
   * Parameter feet: The scheduled feet there.
   * Parameter amount: How much the body is walking there.
   * Parameter hips: The pelvis's joint angles there.
   * Returns: The settled pelvis and feet.
   */
  settle(
    t: number,
    feet: Feet,
    amount?: number,
    hips?: Hips,
    film?: number,
  ): IWalkReachGround;

  /*
   * A foot's settled stance at one of the swings' prepared ends.
   * Parameter side: The foot.
   * Parameter t: The end's action second.
   * Returns: The settled foot there.
   */
  end(side: AutoMovieHumanSide, t: number): IWalkFootEnd;
}
