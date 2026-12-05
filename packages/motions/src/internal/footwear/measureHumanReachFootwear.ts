import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

import { measureWardrobeFoot } from "./measureWardrobeFoot";
import type { HumanThreadInput } from "../apparel/overhead/HumanThreadInput";
import type { IHumanThreadMeasure } from "../apparel/overhead/IHumanThreadMeasure";
import { readHumanReachFootwear as footwear } from "./readHumanReachFootwear";

/** Measure the admitted seated exchange on its natural clock. */
export function measureHumanReachFootwear(
  context: IAutoMovieMotionHumanActionContext,
  props: HumanThreadInput,
): IHumanThreadMeasure {
  return measureWardrobeFoot(...footwear(context, props));
}
