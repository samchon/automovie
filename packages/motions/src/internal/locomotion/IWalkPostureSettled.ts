import type { AutoMovieHumanSide } from "@automovie/interface";

import type { IWalkPostureReached } from "./IWalkPostureReached";
import { type IWalkReachGround } from "../walking-terrain/IWalkReachGround";
import type { IWalkStepFootScheduled } from "../../internal/walk-step-schedule/IWalkStepFootScheduled";

/*
 * The record a stepping take's solve hands the posture, and the chest's
 * counter-rotation.
 */

/*
 * The settled feet and pelvis the gait's posture reads at one second.
 */
export interface IWalkPostureSettled {
  /*
   * Each foot as its schedule has it.
   */
  feet: Record<AutoMovieHumanSide, IWalkStepFootScheduled>;

  /*
   * The pelvis joint's clinical angles, degrees.
   */
  hips: readonly [number, number, number];

  /*
   * The pelvis lowered onto its stances.
   */
  settled: IWalkReachGround;

  /*
   * Each foot as reached from the settled pelvis.
   */
  reached: Record<AutoMovieHumanSide, IWalkPostureReached>;
}
