import { AutoMovieEngineMotionSampling, AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanVariation,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionHumanDefaults } from "../../authoring/AutoMovieMotionHumanDefaults";
import { AutoMovieMotionHumanVariation } from "../../authoring/AutoMovieMotionHumanVariation";
import { HUMAN_REACH_VARIATION_LEAST } from "./HUMAN_REACH_VARIATION_LEAST";
import { humanReachVariationKey } from "./humanReachVariationKey";
import { humanReachVariationWidth } from "./humanReachVariationWidth";
import { scaleHumanReachVariation } from "./scaleHumanReachVariation";

/*
 * How a reach varies with the performer, the hooks `AutoMovieMotionHumanReach`
 * reads (spec §2.11d): an aimed move's progress as submovements, and a goal's
 * endpoint scattered within its tolerance. Feasibility is never judged here:
 * the owner judges every goal on its nominal value, and the variation only
 * moves the trajectory inside what the goal admits, so no refusal depends on the
 * seed.
 */
/*
 * An aimed move's progress over its share of time: the performer's
 * submovements toward a goal (`AutoMovieMotionHumanVariation.submovements`),
 * keyed `reach.<effector>`, over the move's distance and the goal's width
 * along it. A move of no length is minimum-jerk.
 * Parameter context: The occurrence's context.
 * Parameter props: The goal, the move's two ends, its duration and the uses.
 * Returns: The progress, 0 at share 0 and 1 at share 1.
 */
export function humanReachVariationAimed(
  context: IAutoMovieMotionHumanActionContext,
  props: {
    goal: IAutoMovieMotionHumanEffectorGoal;
    rotation: IAutoMovieQuaternion;
    from: IAutoMovieVector3;
    to: IAutoMovieVector3;
    seconds: number;
    uses: IAutoMovieMotionHumanDefault.IUse[];
    variations: IAutoMovieMotionHumanVariation.IUse[];
  },
): (share: number) => number {
  const move: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    props.to,
    props.from,
  );
  const distance: number = AutoMovieEngineVector3.length(move);
  if (distance < HUMAN_REACH_VARIATION_LEAST || !(props.seconds > 0))
    return AutoMovieEngineMotionSampling.minimumJerkShare;
  const target: number =
    humanReachVariationWidth(props.goal, props.rotation, scaleHumanReachVariation(move, distance)) ??
    2 * point(context, props.uses);
  const movement: IAutoMovieMotionHumanVariation.IMovement =
    AutoMovieMotionHumanVariation.submovements(context, {
      key: humanReachVariationKey(props.goal),
      distance,
      target,
      seconds: props.seconds,
    });
  props.variations.push(...movement.uses);
  return (share: number): number => movement.progress(share);
}

/*
 * The default point tolerance's radius, its use recorded.
 */
function point(
  context: IAutoMovieMotionHumanActionContext,
  uses: IAutoMovieMotionHumanDefault.IUse[],
): number {
  const valued: IAutoMovieMotionHumanDefault.IValued =
    AutoMovieMotionHumanDefaults.value(context, { key: "contact.point" });
  uses.push(valued.use);
  return typeof valued.value === "number" ? valued.value : 0;
}
