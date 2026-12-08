import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

import { measureHumanReachFootwear } from "../../footwear/measureHumanReachFootwear";
import { prepareHumanThreadSleeve as prepareSleeve } from "../hands/prepareHumanThreadSleeve";
import type { HumanThreadInput } from "./HumanThreadInput";
import type { IHumanThreadMeasure } from "./IHumanThreadMeasure";
import { measureHumanReachClosedCollar } from "./measureHumanReachClosedCollar";
import { measureHumanReachRemoveClosedCollar } from "./measureHumanReachRemoveClosedCollar";

/** Measure the staged pass before the caller places it on an action clock. */
export function measureHumanReachThread(
  context: IAutoMovieMotionHumanActionContext,
  props: HumanThreadInput,
): IHumanThreadMeasure {
  if (props.limb === "head")
    return props.direction === "off"
      ? measureHumanReachRemoveClosedCollar(context, props)
      : measureHumanReachClosedCollar(context, props);
  if (props.limb === "leftLeg" || props.limb === "rightLeg")
    return measureHumanReachFootwear(context, props);
  return prepareSleeve(context, props).measure;
}
