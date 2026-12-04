import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanDefault,
} from "@automovie/interface";

import { readHumanNumericDefault } from "../../internal/reach-placement/readHumanNumericDefault";
import type { IHumanTraceDefaulted } from "./IHumanTraceDefaulted";

/** Prepare the trace reader for an occurrence's numeric defaults and their uses. */
export function prepareHumanTraceDefaulted(
  context: IAutoMovieMotionHumanActionContext,
): (key: IAutoMovieMotionHumanDefault.Key) => IHumanTraceDefaulted {
  return (key: IAutoMovieMotionHumanDefault.Key): IHumanTraceDefaulted =>
    readHumanNumericDefault(context, key);
}
