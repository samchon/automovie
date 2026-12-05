import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanBend, IAutoMovieMotionHumanActionPlan, IAutoMovieVector3, AutoMovieHumanSide } from "@automovie/interface";
import { BEND_LOWER_REACH } from "../../arm-placement/BEND_LOWER_REACH";
import { chooseHumanTouchStance } from "../../touch-placement/chooseHumanTouchStance";
import { planBendStrategy } from "../planBendStrategy";

import type { AutoMovieBendStrategy } from "./AutoMovieBendStrategy";
import { choose as bendChoose } from "./choose";
import type { ICandidate as IBendCandidate } from "./ICandidate";

/*
 * Bending down to bring a hand to a low point (the floor, a low shelf, a note
 * on the ground) with the feet planted, by a stoop, a squat or a semi-squat,
 * then straightening up.
 *
 * The goal is the palm on the target, facing it from above. The body is found
 * from that goal: the strategy sets how far the hips drop, to the height the
 * body's own leg keeps at the strategy's knee flexion (a stoop's knees as
 * straight as a planted leg holds them, a semi-squat's 90 degrees, a squat's
 * 135, Washmuth, McAfee and Bickel 2022; `bendLowerHipShare`), and the trunk
 * then inclines forward just enough to bring the shoulder within the arm's
 * reach of the target (`BEND_LOWER_REACH`, where freely reaching people lean in,
 * of the arm's length plus the palm's offset), found by bisection. A stoop
 * carries its measured hip retreat from Kim and Yoo (2018). An explicitly
 * balanced bend may add a shift. The inclination is shared by the lumbopelvic
 * rhythm of forward bending: about 40 degrees of lumbar flexion against 70 of
 * hip flexion at full bending (Esola et al. 1996, Spine 21:71), so the pelvis
 * pitches 0.64 of it, the lumbar spine flexes 0.28 and the thorax 0.08
 * (`HumanTrunk.incline`). The legs are solved onto the planted feet, lowering
 * the pelvis where a leg could not reach (`resolveHumanPosture.lower`); a
 * squat, which outruns the ankles' 20 degree dorsiflexion range, lets the heels
 * rise up to 30 degrees, the feet rolling on their balls (provisional). The arm
 * goes onto the palm's goal and the gaze onto the target, and the free hand
 * braces on its own thigh just above the knee (Kingma, Faber and van Dieen
 * 2016, J Biomech 49:881, on supporting the trunk with a hand on the thigh
 * while lifting). No lifting technique is shown to be better than another (van
 * Dieen, Hoozemans and Toussaint 1999, Clin Biomech 14:685), so `auto` takes
 * the semi-squat for targets below mid-shank and the stoop above, the rule the
 * campaign sets, and squats where the semi-squat cannot reach (a short-armed
 * body cannot reach the floor from a semi-squat).
 *
 * The descent takes the time of a movement that stops on a target for the
 * hand's travel, the package's timing owner for aimed movements
 * (`motionHumanTiming.aimed`, McIntosh et al. 2018's two-factor fit,
 * the palm's target a point), scaled from 1.4 to 1.0 by the `speed` axis; the
 * hand holds for `hold` seconds and the rise takes the same time. Events:
 * `contact` and `deepest` at the bottom, `upright` at the end. A target the
 * strategy cannot reach is refused with the lowest height it reaches.
 */

/**
 * Plan a bend: choose the strategy, solve the balance shift and the least
 * trunk inclination that brings the palm to the target, time the descent as
 * an aimed movement, and return postures that lower the body, put the palm on
 * the target and the free palm on its thigh, hold, and rise.
 * Parameter context: The action's context.
 * Returns: The plan.
 * When the target lies beyond the strategy's reach, or
 * the hold is negative.
 */
export function plan(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanBend.IParams>,
): IAutoMovieMotionHumanActionPlan {
  const target: IAutoMovieVector3 = context.prepareAim(
    context.params.target,
  )(context.offset).point;
  const requested: IAutoMovieMotionHumanBend.Strategy =
    context.params.strategy ?? "auto";
  if (context.params.target.kind !== "self")
    return planBendStrategy(context, requested, target);
  // A surface on the moving body can be occluded by the lowered thigh
  // even when the shoulder lies within reach. Admit the complete arm
  // trajectory before committing to one of the law's lowering strategies.
  const nominal: AutoMovieBendStrategy = bendChoose(
    context.body,
    target,
    requested,
  );
  const lowering: readonly AutoMovieBendStrategy[] = [
    "stoop",
    "semiSquat",
    "squat",
  ];
  const candidates: readonly AutoMovieBendStrategy[] =
    requested === "auto"
      ? [
          nominal,
          ...lowering.filter(
            (one: AutoMovieBendStrategy): boolean => one !== nominal,
          ),
        ]
      : [nominal];
  const side: AutoMovieHumanSide = context.params.hand ?? "right";
  const elbow: number =
    ((context.body.relaxed[`${side}LowerArm`]?.[0] ?? 0) * Math.PI) / 180;
  const upper: number = context.body.measure.upperArm;
  const lower: number = context.body.measure.forearm;
  // Voluntary trunk recruitment begins before anatomical extension runs
  // out. If that preferred trajectory is obstructed, a relaxed elbow still
  // reaches the law-of-cosines span without locking the hinge.
  const available: number = Math.sqrt(
    upper * upper + lower * lower + 2 * upper * lower * Math.cos(elbow),
  );
  const comfortable: number = BEND_LOWER_REACH * (upper + lower);

  // The law's candidates in its order of preference, the trunk unaligned
  // first, each strategy at the comfortable reach and then at the relaxed
  // elbow's span; the first whose whole arm trajectory admits is the stance
  // (`chooseHumanTouchStance`).
  const lowerings: IBendCandidate[] = [false, true].flatMap(
    (alignTrunk: boolean): IBendCandidate[] =>
      [...candidates].flatMap(
        (strategy: AutoMovieBendStrategy): IBendCandidate[] =>
          [...[comfortable, Math.max(comfortable, available)]].map(
            (reach: number): IBendCandidate => ({
              alignTrunk,
              strategy,
              reach,
            }),
          ),
      ),
  );
  return chooseHumanTouchStance<
    IBendCandidate,
    IAutoMovieMotionHumanActionPlan
  >({
    candidates: lowerings,
    reach: (candidate: IBendCandidate): IAutoMovieMotionHumanActionPlan =>
      planBendStrategy(
        context,
        candidate.strategy,
        target,
        candidate.reach,
        candidate.alignTrunk,
      ),
  });
}
