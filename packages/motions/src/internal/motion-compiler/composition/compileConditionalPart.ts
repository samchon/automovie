import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";

import { withContactWarnings } from "../../partner-contact/withContactWarnings";
import { prepareHumanOperand } from "./prepareHumanOperand";

/**
 * Publish two dependent layers as one admitted operation. A prior refusal
 * blocks the companion. A refused companion supersedes the provisional
 * layer while preserving both sets of findings in execution order.
 */
export function compileConditionalPart<Kind extends IAutoMovieMotionHumanOperand["type"]>(
  operation: Kind,
): <Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  phases: IAutoMovieMotionHumanPhases<Instant>,
  prior: IAutoMovieMotionHumanAuthoring.IPartOutcome | undefined,
  operand: Extract<IAutoMovieMotionHumanOperand<Instant>, { type: Kind }>,
) => IAutoMovieMotionHumanAuthoring.IPartOutcome[] {
  type Outcome = IAutoMovieMotionHumanAuthoring.IPartOutcome;
  return <Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    phases: IAutoMovieMotionHumanPhases<Instant>,
    prior: Outcome | undefined,
    operand: Extract<IAutoMovieMotionHumanOperand<Instant>, { type: Kind }>,
  ): Outcome[] => {
    if (prior !== undefined && "success" in prior && !prior.success)
      return [prior];
    const result: Outcome = prepareHumanOperand<Instant>(
      context,
      phases,
      operation,
      operand,
      0,
    );
    if (prior === undefined) return [result];
    if ("success" in result && !result.success)
      return ["success" in prior ? withContactWarnings(result, prior) : result];
    return [prior, result];
  };
}
