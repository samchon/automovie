import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanBase,
} from "@automovie/interface";

import { prepareHumanSupportedAction } from "../../base/prepareHumanSupportedAction";
import { compileHumanPart } from "./compileHumanPart";

/** Bind a support once and evaluate its continuation only on accepted placement. */
export function compileMotionSupport(): (
  context: IAutoMovieMotionHumanActionContext,
  request: IAutoMovieMotionHumanBase.ISupport<string>,
  continuation: Parameters<typeof prepareHumanSupportedAction>[3],
) => ReturnType<typeof prepareHumanSupportedAction> {
  const support: ReturnType<typeof compileHumanPart<string>> =
    compileHumanPart<string>(
      { type: "input", operation: "support", index: 0 },
      true,
    );
  return (
    context: IAutoMovieMotionHumanActionContext,
    request: IAutoMovieMotionHumanBase.ISupport<string>,
    continuation: Parameters<typeof prepareHumanSupportedAction>[3],
  ): ReturnType<typeof prepareHumanSupportedAction> => {
    const { phases, ...props }: typeof request = request;
    const fit: IAutoMovieMotionHumanAuthoring.IPartOutcome = support(
      context,
      phases,
      {
        operands: [{ type: "support", props }],
      },
      undefined,
      [],
    )!;
    if (!("success" in
      fit))
      throw new Error("Support admission must report its outcome.");
    return prepareHumanSupportedAction(context, phases, fit, continuation);
  };
}
