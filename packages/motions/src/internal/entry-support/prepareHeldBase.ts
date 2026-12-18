import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieResult,
} from "@automovie/interface";

import { admitExpectedHumanBase } from "./admitExpectedHumanBase";
import { prepareEnteredBase } from "../motion-compiler/composition/prepareEnteredBase";

/** Hold the requested base through the authored phase. */
export function prepareHeldBase(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanBase.IProps<string>,
  kind: "seated" | "kneeling" | "lying",
): IAutoMovieResult<IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionError, null> {
  const entry: ReturnType<typeof admitExpectedHumanBase> = admitExpectedHumanBase(
    context,
    kind,
  );
  if (!entry.success) return entry;
  return { ...entry, value: prepareEnteredBase(context, props) };
}
