import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

import { measureWardrobeFoot } from "../../dressing/internal/measureWardrobeFoot";
import type { HumanThreadInput } from "./HumanThreadInput";
import type { IHumanThreadMeasure } from "./IHumanThreadMeasure";
import { readHumanReachFootwear as footwear } from "./readHumanReachFootwear";

/** Measure the admitted seated exchange on its natural clock. */
export function measureHumanReachFootwear(
  context: IAutoMovieMotionHumanActionContext,
  props: HumanThreadInput,
): IHumanThreadMeasure {
  return measureWardrobeFoot(...footwear(context, props));
}
