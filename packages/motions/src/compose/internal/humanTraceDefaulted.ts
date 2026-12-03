import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanDefault } from "@automovie/interface";

import { AutoMovieMotionHumanDefaults } from "../../authoring/AutoMovieMotionHumanDefaults";

/*
 * A numeric default's value for this occurrence and its use.
 */
export function prepareHumanTraceDefaulted(
  context: IAutoMovieMotionHumanActionContext,
): (key: IAutoMovieMotionHumanDefault.Key) => IHumanTraceDefaulted {
  return (key: IAutoMovieMotionHumanDefault.Key): IHumanTraceDefaulted => {
    const valued: IAutoMovieMotionHumanDefault.IValued =
      AutoMovieMotionHumanDefaults.value(context, { key });
    return {
      value: typeof valued.value === "number" ? valued.value : 0,
      use: valued.use,
    };
  };
}

/*
 * A numeric default read for an occurrence.
 */
export interface IHumanTraceDefaulted {
  /*
   * Its value.
   */
  value: number;

  /*
   * Its use.
   */
  use: IAutoMovieMotionHumanDefault.IUse;
}
