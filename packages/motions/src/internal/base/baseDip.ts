import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanBase, IAutoMovieMotionHumanPreparedPart } from "@automovie/interface";
import { expectHumanBase } from "../entry-support/expectHumanBase";
import { prepareBaseDip } from "../prepared-tracks/prepareBaseDip";

import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";

/**
 * Lower and return the pelvis over the two entry foot plants.
 */
export function baseDip<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanBase.IDip<Instant>,
): IAutoMovieMotionHumanPreparedPart {
  expectHumanBase(context, "standing");
  return prepareBaseDip(context, props, AutoMovieMotionHumanBase.entered(context, props));
}
