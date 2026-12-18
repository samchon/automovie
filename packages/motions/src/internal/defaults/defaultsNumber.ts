import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanDefault,
} from "@automovie/interface";

import { defaultsValue } from "./defaultsValue";

/**
 * A numeric default for this occurrence, read as `defaultsValue` reads it:
 * every key but the recourse ladder, whose value is a list.
 */
export function defaultsNumber(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanDefault.INumericValue,
): IAutoMovieMotionHumanDefault.INumbered {
  const valued: IAutoMovieMotionHumanDefault.IValued = defaultsValue(context, props);
  if (typeof valued.value !== "number")
    throw new Error(`Numeric default ${props.key} has a list-valued entry or override.`);
  return { value: valued.value, use: valued.use };
}
