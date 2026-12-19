import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanRopeTraverseRope,
  IAutoMovieResult,
} from "@automovie/interface";

import { prepareHumanPlan } from "../action-preparation/prepareHumanPlan";
import { planRopeTraverse } from "./planRopeTraverse";

/**
 * Traverse a level rope hand over hand, hanging below it, or in a monkey
 * crawl with both feet hooked over it behind the hands.
 *
 * From standing under the rope both hands take it, the feet leave the floor
 * one at a time into the hang, and in a monkey crawl the feet swing up over
 * the rope one at a time. The hand on the side the body travels toward leads;
 * then the rear hand passes the front one by a step (the defaults key
 * `rope.step`, arm lengths) until the front hand reaches the end, the hooked
 * feet following `rope.hooked` hip heights behind the rear hand on separate
 * sections of the rope. A hand hangs over the rope in an overhand grip, its
 * palm on the rope's top, so the wrist keeps one attitude along it. A monkey
 * crawl turns a quarter away from the travel and lies back under the rope,
 * the head toward the travel and the hooked ankles behind (the commando or
 * monkey crawl of military obstacle trajectories). A free hang tucks the hips and
 * knees clear of the floor; a monkey crawl's hooked feet shape the body
 * instead. The body is the hang
 * base's (`AutoMovieMotionHumanBase.hang`): each move's new hold bears before
 * the old one lets go.
 *
 * Each move lasts `rope.beat`, which the performer's manner varies by
 * skill and seed. Events: `grip`, `leftOff`, `hang`, in a monkey crawl
 * `hookLeft` and `hookRight`, then `move<k>` per hand move.
 * Parameter context: The action's displayed entry and prop readers.
 * Parameter p: The traverse.
 * Returns: The crossing's clock and fitted supports for composition.
 * Refuses (reach, `along`) when the distance runs past the rope's end and
 * (reach, `line`) when the rope is beyond the standing reach.
 */
export function prepareBaseRopeTraverse(
  context: IAutoMovieMotionHumanActionContext,
  p: IAutoMovieMotionHumanRopeTraverseRope | IAutoMovieMotionHumanBase.IHookedTraverseContinuation,
): IAutoMovieResult<IAutoMovieMotionHumanBase.IPreparedRopeTraverse, IAutoMovieMotionError, IAutoMovieMotionHumanBase.IPreparedRopeTraverse | null> {
  const course = planRopeTraverse(context, p);
  if (!course.success && course.value === null) return { ...course, value: null };
  const { phases, motion } = course.value!;
  return { ...course, value: { phases, base: prepareHumanPlan(motion) } };
}
