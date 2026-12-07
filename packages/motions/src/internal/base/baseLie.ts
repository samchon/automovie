import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

import { prepareHeldBase } from "../entry-support/prepareHeldBase";

/**
 * Stay lying for the whole act, supine, prone or on a side, exactly as the
 * body lay down.
 */
export function baseLie(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanBase.IProps<string>,
): IAutoMovieMotionHumanPreparedPart {
  return prepareHeldBase(context, props, "lying");
}
