import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanMartialArt,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanPhases } from "../../../authoring/AutoMovieMotionHumanPhases";
import { planHumanAction } from "../../action-preparation/planHumanAction";
import { prepareHumanPlan } from "../../action-preparation/prepareHumanPlan";
import { interrupts as martialArtInterrupts } from "./interrupts";
import { plan as martialArtPlan } from "./plan";

/*
 * Martial-art forms other than kickboxing: the karate horse stance
 * (kiba-dachi), alternating straight punches from it (choku-zuki) and the tai
 * chi push in a bow stance.
 *
 * - Horse stance: the left foot steps out until the feet stand two shoulder
 *   widths apart (provisional) and the hips sink a fifth of the thigh
 *   (provisional), held, and the foot steps back.
 * - Choku-zuki: each fist leaves a waist-high chamber outside the live shoulder
 *   and passes around the flank before reaching the midline at chest height.
 *   The other fist returns to its chamber (hikite). Upper-arm and forearm radii
 *   provide provisional clearance for the tucked elbow as it turns. Each punch
 *   extends in 0.2 s and stays 0.2 s, inside the 400 ms a choku-zuki takes
 *   (VencesBrito et al. 2011); the hands alternate.
 * - Tai chi push: the lead foot steps ahead a provisional 0.35 statures over
 *   3.3 s as the hips come half the step forward and sink until both legs
 *   reach their feet. Over 3 s more the weight shifts to six tenths of the step
 *   as the palms push to an arm's reach ahead. The weight shifts back over 3 s,
 *   and the foot returns over 3.3 s. These timings stage the slow, continuous
 *   form of tai chi (Wu and Hitt 2005).
 *
 * The karate and tai chi stance phrases link their own support transfers and
 * arm carriage on a single clock. The taekwondo and Muay Thai solo resets share
 * that support and recovery clock under their styles' low and high guards.
 * Their distinct pelvis paths and guard sites are authored blocking for screen
 * animation.
 */

/**
 * Plan a martial-art technique.
 * Parameter context: The action's context.
 * Returns: The plan.
 * When the count is not a positive whole number or the
 * hold is negative.
 */
export function template(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanMartialArt.IParams>,
): IAutoMovieMotionHumanPrepared {
  const motion: IAutoMovieMotionHumanActionPlan = martialArtPlan(context);
  const phases = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [{ name: "form", length: motion.end, fixed: true, event: false }],
  });
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases: { ...phases, events: () => [] },
    base: prepareHumanPlan(planHumanAction(motion, context)),
    parts: [],
    interrupts: martialArtInterrupts,
    family: "martialArt",
  });
}
