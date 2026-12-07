import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { prepareBaseNestle } from "../approach-placement/prepareBaseNestle";
import { expectHumanBase } from "../entry-support/expectHumanBase";

/**
 * Slide a lying body to a partner's region and follow it from contact.
 */
export function baseNestle<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanBase.INestle<Instant>,
): IAutoMovieMotionHumanPreparedPart {
  expectHumanBase(context, "lying");
  return prepareBaseNestle(
    context,
    props,
    AutoMovieMotionHumanBase.entered(context, props),
  );
}
