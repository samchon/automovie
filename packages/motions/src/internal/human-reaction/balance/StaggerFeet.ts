import type {
  AutoMovieHumanSide,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IWalkReachGround } from "../../walking-terrain/IWalkReachGround";
import type { IStaggerDorsalFoot } from "./IStaggerDorsalFoot";
import type { IStaggerDorsalPlant } from "./IStaggerDorsalPlant";
import type { ISolveResult } from "./stagger-feet/ISolveResult";
import { staggerLean } from "./staggerLean";

/**
 * A stagger's feet and pelvis at every second of its plan (`stagger`).
 *
 * The pelvis follows the recovery's centre of mass trajectory, and the feet
 * stand where the steps put them. Each swing is a walking foot's swing, risen
 * first by walking's least toe clearance and bowed around the standing foot
 * where it would pass into it (`staggerSwingBow`).
 *
 * Every reading is a prepared curve evaluated at the second plus the walk's
 * own settling of the pelvis. The trunk leans and the root carries the centre
 * of mass's travel less the lean's shift (`staggerLean`), lowered to the
 * height the planted legs allow (`walkReachGround`). A swinging foot follows
 * its walking-foot curve (`walkFoot.prepareSwing`) between its settled ends,
 * held inside its leg's ranges under that pelvis (`walkReach.prepareSwing`).
 * The legs' admission (`staggerAdmission`) already read this pelvis at every
 * step's mid-swing and landing.
 *
 * Preparation takes the body-only swing reach once, and under the plan's
 * level shift of the root every step's endpoints, swing reader and bow.
 */
export interface StaggerFeet {
  /**
   * The pelvis and stances at a second: the root carrying the centre of mass's
   * travel less the trunk lean's shift of it, moved by the plan's balance
   * shift, settled over the feet as the walk settles its pelvis on the hip
   * joints the trunk's tilt about the hips carries (`walkReachHeld.tilt`): the
   * pelvis as the plan shows it. Settled on the upright hips of the unshifted
   * root and then shifted and tilted, a leg standing at its knee's least bend
   * was asked for a hip some millimetres further than it reaches, and its foot
   * left the floor.
   *
   * @param t Seconds since the push.
   * @param feet The scheduled feet at that second.
   * @param at The lean's reading at the second (`staggerLean`): the upright
   *   root before lowering, the trunk's tilt and the reaction's share, over
   *   which the lowering comes in from the entry's height; read when absent.
   * @param shift The plan's level shift of the root at the second, world
   *   metres; none when absent.
   * @returns The settled pelvis (its root shifted, its rotation the tilted
   *   one), feet and contacts.
   */
  readonly settle: (
    t: number,
    feet: Record<AutoMovieHumanSide, IStaggerDorsalFoot>,
    at?: ReturnType<ReturnType<typeof staggerLean>>,
    shift?: IAutoMovieVector3,
  ) => IWalkReachGround;

  /**
   * The standing feet, each at the placement its latest landed step supplied.
   */
  readonly standing: (
    t: number,
  ) => Record<AutoMovieHumanSide, IStaggerDorsalPlant>;

  /**
   * The standing schedule with each active walking-foot swing written over it.
   */
  readonly scheduled: (
    t: number,
  ) => Record<AutoMovieHumanSide, IStaggerDorsalFoot>;

  /**
   * The feet, the pelvis and the reached feet at a second: a swinging foot held
   * inside its leg's ranges under the settled pelvis and off the floor
   * (`walkReach.swing`).
   *
   * @param t Seconds since the push.
   * @param shift The plan's level shift of the root at the second, world
   *   metres; none when absent.
   * @returns The scheduled, settled and reached feet.
   */
  readonly solve: (t: number, shift?: IAutoMovieVector3) => ISolveResult;
}
