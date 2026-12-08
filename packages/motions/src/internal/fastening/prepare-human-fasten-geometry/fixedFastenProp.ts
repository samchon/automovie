import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPropReader,
} from "@automovie/interface";

import { fastenAffordance } from "./fastenAffordance";

/** Admit a stationary rigid prop for the straight, world-space stroke. */
export function fixedFastenProp(
  context: IAutoMovieMotionHumanActionContext,
  subject: string,
  axis: string,
): IAutoMovieMotionHumanPropReader {
  const reader: IAutoMovieMotionHumanPropReader = context.prop(subject);
  const prop: IAutoMovieMotionHumanPropReader["prop"] = reader.prop;
  if (
    prop.fixed !== true ||
    prop.motion !== undefined ||
    prop.worn !== undefined ||
    prop.mounted !== undefined ||
    prop.soft !== undefined
  )
    fastenAffordance(axis, subject, "the fastener or brace must belong to a fixed rigid prop", "stage a fixed articulated fixture");
  return reader;
}
