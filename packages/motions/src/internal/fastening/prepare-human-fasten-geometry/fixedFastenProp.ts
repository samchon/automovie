import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPropReader,
} from "@automovie/interface";

import { fastenAffordance } from "./fastenAffordance";
import { readHumanValidation } from "../../human-refusal-diagnostics/readHumanValidation";

/** Admit a stationary rigid prop for the straight, world-space stroke. */
export function fixedFastenProp(
  context: IAutoMovieMotionHumanActionContext,
  subject: string,
  axis: string,
  time: number = 0,
): ReturnType<typeof readHumanValidation<IAutoMovieMotionHumanPropReader>> {
  const read: ReturnType<typeof readHumanValidation<IAutoMovieMotionHumanPropReader>> = readHumanValidation(context, () => context.prop(subject), time);
  if (!read.success) return read;
  const reader: IAutoMovieMotionHumanPropReader = read.value;
  const prop: IAutoMovieMotionHumanPropReader["prop"] = reader.prop;
  if (
    prop.fixed !== true ||
    prop.motion !== undefined ||
    prop.worn !== undefined ||
    prop.mounted !== undefined ||
    prop.soft !== undefined
  )
    return fastenAffordance(axis, subject, "the fastener or brace must belong to a fixed rigid prop", "stage a fixed articulated fixture", context.offset + time);
  return read;
}
