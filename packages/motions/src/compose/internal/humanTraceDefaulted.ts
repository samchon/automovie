import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanDefault } from "@automovie/interface";

import { AutoMovieMotionHumanDefaults } from "../../authoring/AutoMovieMotionHumanDefaults";

/*
 * A numeric default's value for this occurrence, its use recorded.
 */
export function humanTraceDefaulted(
  context: IAutoMovieMotionHumanActionContext,
  key: IAutoMovieMotionHumanDefault.Key,
  uses: IAutoMovieMotionHumanDefault.IUse[],
): number {
  const valued: IAutoMovieMotionHumanDefault.IValued =
    AutoMovieMotionHumanDefaults.value(context, { key });
  uses.push(valued.use);
  return typeof valued.value === "number" ? valued.value : 0;
}
