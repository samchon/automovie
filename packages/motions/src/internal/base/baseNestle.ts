import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanBase, IAutoMovieMotionHumanPreparedPart } from "@automovie/interface";
import { expectHumanBase } from "../entry-support/expectHumanBase";
import { prepareBaseNestle } from "../approach-placement/prepareBaseNestle";

import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";

/**
 * Slide a lying body to a partner's region and follow it from contact.
 */
export function baseNestle<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanBase.INestle<Instant>,
): IAutoMovieMotionHumanPreparedPart {
  expectHumanBase(context, "lying");
  return prepareBaseNestle(context, props, AutoMovieMotionHumanBase.entered(context, props));
}
