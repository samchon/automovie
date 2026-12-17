import type {
  IAutoMovieMotionDefinition,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBinding,
  IAutoMovieMotionHumanComposition,
  IAutoMovieMotionProgramError,
} from "@automovie/interface";

import type { AutoMovieMotionHumanAuthoring } from "../../../primitives/human/authoring/pose/AutoMovieMotionHumanAuthoring";
import { toHumanMotionError } from "../../human-refusal-diagnostics/toHumanMotionError";
import type { prepareHumanAuthoringResult } from "../../part-composition/prepareHumanAuthoringResult";
import type { IMotionSourceScope } from "../IMotionSourceScope";
import { lowerMotionProgram } from "../lowerMotionProgram";

/** Lower the ordered part producers once. Only a reached attempt binds handles or prepares motion. */
export function compileHumanComposition<Phase extends string, Alias extends string = never>(
  declaration: IAutoMovieMotionHumanComposition<Phase, Alias>,
  options?: Pick<IMotionSourceScope, "bindSupportedEnds">,
): (
  context: IAutoMovieMotionHumanActionContext,
  binding?: IAutoMovieMotionHumanBinding<Phase, Alias>,
) => ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> {
  // Compile the same operation as an enclosing call. Its only requested
  // result is the action itself, so no generic binder is needed per attempt.
  const lowered: ReturnType<typeof lowerMotionProgram> = lowerMotionProgram(
    {
      roots: [
        {
          name: "human",
          parameters: [{ type: "human", name: "action" }],
          commands: [
            {
              type: "compose",
              source: "human",
              input: "action",
              law: declaration,
            },
          ],
          outputs: [0],
        },
      ],
    },
    { source: declaration, ...options },
  );
  if (!lowered.success)
    return (
      context: IAutoMovieMotionHumanActionContext,
    ): ReturnType<typeof prepareHumanAuthoringResult> => {
    const offset: number = context.offset;
    return {
      success: false,
      value: null,
      errors: lowered.errors.map(
        (issue: IAutoMovieMotionProgramError): IAutoMovieMotionError =>
          toHumanMotionError(
            {
              kind: "parameter",
              axis: issue.path,
              value: issue.value,
              reason: issue.reason,
              fix: issue.fix,
            },
            offset,
          ),
      ),
    };
  };
  const root: IAutoMovieMotionDefinition = lowered.value.roots[0]!;
  return lowered.value.blocks.get(root)!.humans.get(0)!.prepare;
}
