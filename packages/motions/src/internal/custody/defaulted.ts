import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanDefault,
} from "@automovie/interface";

import { defaultsValue } from "../defaults/defaultsValue";

/**
 * A numeric default's value for this occurrence and its use.
 */
export function defaulted(
  context: IAutoMovieMotionHumanActionContext,
  key: IAutoMovieMotionHumanDefault.Key,
): IAutoMovieMotionHumanDefault.INumbered {
  const valued: IAutoMovieMotionHumanDefault.IValued =
    defaultsValue(context, { key });
  return {
    value: typeof valued.value === "number" ? valued.value : 0,
    use: valued.use,
  };
}
