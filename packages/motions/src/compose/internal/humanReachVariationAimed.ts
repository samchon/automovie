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
import { prepareHumanReachVariationWidth } from "./humanReachVariationWidth";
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
 * Parameter props: The goal, the move's two ends and its interval.
 * Returns: The progress, 0 at ratio 0 and 1 at ratio 1, and the defaults and the
 * variations it used.
 */
export function prepareHumanReachVariationAimed(
  context: IAutoMovieMotionHumanActionContext,
  props: {
    goal: IAutoMovieMotionHumanEffectorGoal;
    rotation: IAutoMovieQuaternion;
    from: IAutoMovieVector3;
    to: IAutoMovieVector3;
    start: number;
    end: number;
  },
): IAimed {
  const move: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    props.to,
    props.from,
  );
  const distance: number = AutoMovieEngineVector3.length(move);
  const duration: number = props.end - props.start;
  if (distance < HUMAN_REACH_VARIATION_LEAST || !(duration > 0))
    return {
      progress: AutoMovieEngineMotionSampling.prepareMinimumJerk().share,
      uses: [],
      variations: [],
    };
  const width: number | undefined = prepareHumanReachVariationWidth(props.goal)(
    props.rotation,
    scaleHumanReachVariation(move, distance),
  );
  const tolerance: IAutoMovieMotionHumanDefault.IValued | undefined =
    width === undefined
      ? AutoMovieMotionHumanDefaults.value(context, { key: "contact.point" })
      : undefined;
  const movement: IAutoMovieMotionHumanVariation.IMovement =
    AutoMovieMotionHumanVariation.submovements(context, {
      key: humanReachVariationKey(props.goal),
      distance,
      // The default point tolerance's radius where the goal has no width.
      target:
        width ??
        2 * (typeof tolerance?.value === "number" ? tolerance.value : 0),
      duration,
    });
  return {
    progress: (ratio: number): number => movement.ratio(ratio),
    uses: tolerance === undefined ? [] : [tolerance.use],
    variations: movement.uses,
  };
}

/*
 * An aimed move's progress, with the defaults and the variations it used.
 */
interface IAimed {
  progress: (ratio: number) => number;
  uses: readonly IAutoMovieMotionHumanDefault.IUse[];
  variations: readonly IAutoMovieMotionHumanVariation.IUse[];
}
