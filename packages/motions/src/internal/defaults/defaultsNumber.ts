import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanDefault,
} from "@automovie/interface";

import { AutoMovieMotionHumanDefaults } from "../../authoring/AutoMovieMotionHumanDefaults";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/**
 * A numeric default for this occurrence, read as `value` reads it: every key
 * but the recourse ladder, whose value is a list.
 */
export function defaultsNumber(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanDefault.IValue,
): IAutoMovieMotionHumanDefault.INumbered {
  const valued: IAutoMovieMotionHumanDefault.IValued = AutoMovieMotionHumanDefaults.value(
    context,
    props,
  );
  if (typeof valued.value !== "number")
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "key",
      value: props.key,
      reason: `${props.key} holds a list, not a number`,
      fix: "read a list-valued key with AutoMovieMotionHumanDefaults.value",
    });
  return { value: valued.value, use: valued.use };
}
