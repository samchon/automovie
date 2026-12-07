import { expectHumanBase } from "./expectHumanBase";
import { prepareEnteredBase } from "./prepareEnteredBase";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

/** Hold the requested base through the authored phase. */
export function prepareHeldBase(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanBase.IProps<string>,
  kind: "seated" | "kneeling" | "lying",
): IAutoMovieMotionHumanPreparedPart {
  expectHumanBase(context, kind);
  return prepareEnteredBase(context, props);
}
