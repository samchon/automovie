import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanDefault,
} from "@automovie/interface";

import { AutoMovieMotionHumanDefaults } from "../../primitives/human/authoring/variation/AutoMovieMotionHumanDefaults";

/**
 * A numeric default's value for this occurrence and its use.
 */
export function defaulted(
  context: IAutoMovieMotionHumanActionContext,
  key: IAutoMovieMotionHumanDefault.Key,
): IAutoMovieMotionHumanDefault.INumbered {
  const valued: IAutoMovieMotionHumanDefault.IValued =
    AutoMovieMotionHumanDefaults.value(context, { key });
  return {
    value: typeof valued.value === "number" ? valued.value : 0,
    use: valued.use,
  };
}
