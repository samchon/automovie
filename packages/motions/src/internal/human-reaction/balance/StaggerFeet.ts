import type { AutoMovieHumanSide, IAutoMovieVector3 } from "@automovie/interface";
import type { IWalkReachGround } from "../../../compose/locomotion/IWalkReachGround";
import type { IStaggerDorsalFoot } from "./IStaggerDorsalFoot";
import type { IStaggerDorsalPlant } from "./IStaggerDorsalPlant";
import { staggerLean } from "./staggerLean";
import type { ISolveResult } from "./stagger-feet/ISolveResult";

/**
 * A stagger's feet and pelvis at every second of its plan (`stagger`): the
 * pelvis carried by the recovery's centre of mass trajectory, the feet standing
 * where the steps put them, and each step's swing as a walking foot swings,
 * risen first by the least toe clearance of walking and bowed around the
 * standing foot where it would pass into it.
 *
 * Every reading is a prepared curve evaluated at the second plus the walk's own
 * settling of the pelvis over its feet: the trunk leans and the root carries
 * the centre of mass's travel less the lean's shift of it (`staggerLean`),
 * lowered to the height its planted legs allow (`walkReachGround`, a scalar
 * root of each leg's closed-form reach claim, its heel rising about the ball
 * where the ankle runs out of room); a swinging foot follows its prepared
 * walking-foot curve (`walkFoot.prepareSwing`) between its two settled ends,
 * its bow fixed in closed form for its step (`staggerSwingBow`), and is held
 * inside its leg's ranges under that pelvis (`walkReach.prepareSwing`). The
 * legs' admission (`staggerAdmission`) already read this same pelvis at every
 * step's mid-swing and landing.
 *
 * The preparation takes the body-only swing reach once, and under the plan's
 * level shift of the root every step's endpoints, swing reader and bow.
 */
export interface StaggerFeet {
  /*
   * The pelvis and stances at a second: the root carrying the centre of mass's
   * travel less the trunk lean's shift of it, moved by the plan's balance
   * shift, settled over the feet as the walk settles its pelvis on the hip
   * joints the trunk's tilt about the hips carries (`walkReachHeld.tilt`): the
   * pelvis as the plan shows it. Settled on the upright hips of the unshifted
   * root and then shifted and tilted, a leg standing at its knee's least bend
   * was asked for a hip some millimetres further than it reaches, and its foot
   * left the floor.
   * Parameter t: Seconds since the push.
   * Parameter feet: The scheduled feet at that second.
   * Parameter at: The lean's reading at the second (`staggerLean`): the upright
   * root before lowering, the trunk's tilt and the reaction's share, over
   * which the lowering comes in from the entry's height; read when absent.
   * Parameter shift: The plan's level shift of the root at the second, world
   * metres; none when absent.
   * Returns: The settled pelvis (its root shifted, its rotation the tilted
   * one), feet and contacts.
   */
  readonly settle: (
    t: number,
    feet: Record<AutoMovieHumanSide, IStaggerDorsalFoot>,
    at?: ReturnType<ReturnType<typeof staggerLean>>,
    shift?: IAutoMovieVector3,
  ) => IWalkReachGround;

  /*
   * The standing feet, each at the placement its latest landed step supplied.
   */
  readonly standing: (
    t: number,
  ) => Record<AutoMovieHumanSide, IStaggerDorsalPlant>;

  /*
   * The standing schedule with each active walking-foot swing written over it.
   */
  readonly scheduled: (
    t: number,
  ) => Record<AutoMovieHumanSide, IStaggerDorsalFoot>;

  /*
   * The feet, the pelvis and the reached feet at a second: a swinging foot held
   * inside its leg's ranges under the settled pelvis and off the floor
   * (`walkReach.swing`).
   * Parameter t: Seconds since the push.
   * Parameter shift: The plan's level shift of the root at the second, world
   * metres; none when absent.
   * Returns: The scheduled, settled and reached feet.
   */
  readonly solve: (t: number, shift?: IAutoMovieVector3) => ISolveResult;
}
