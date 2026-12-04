import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

import { measureWardrobeFoot } from "../../internal/footwear/measureWardrobeFoot";
import type { HumanThreadInput } from "../../internal/apparel/overhead/HumanThreadInput";
import type { IHumanThreadMeasure } from "../../internal/apparel/overhead/IHumanThreadMeasure";
import { readHumanReachFootwear as footwear } from "./readHumanReachFootwear";

/** Measure the admitted seated exchange on its natural clock. */
export function measureHumanReachFootwear(
  context: IAutoMovieMotionHumanActionContext,
  props: HumanThreadInput,
): IHumanThreadMeasure {
  return measureWardrobeFoot(...footwear(context, props));
}
