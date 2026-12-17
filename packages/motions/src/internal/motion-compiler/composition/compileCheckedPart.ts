import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieResult,
} from "@automovie/interface";

import { withContactWarnings } from "../../partner-contact/withContactWarnings";
import { compileConditionalPart } from "./compileConditionalPart";
import { prepareHumanOperand } from "./prepareHumanOperand";

/**
 * Check a provisional part on its own support before admitting its companion.
 * A refused source retains its prefix. A failed check withdraws the source,
 * but its warnings still precede the finding and the companion stays idle.
 */
export const compileCheckedPart = <
  Source extends IAutoMovieMotionHumanOperand["type"],
  Companion extends IAutoMovieMotionHumanOperand["type"],
>(source: Source, companion: Companion) => {
  const publish: ReturnType<typeof compileConditionalPart<Companion>> = compileConditionalPart(
    companion,
  );
  return <Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    phases: IAutoMovieMotionHumanPhases<Instant>,
    over: IAutoMovieMotionHumanActionContext,
    operand: Extract<IAutoMovieMotionHumanOperand<Instant>, { type: Source }>,
    check: (part: IAutoMovieMotionHumanPreparedPart) =>
      IAutoMovieResult.IFailure<null, IAutoMovieMotionError> | undefined,
    next: Extract<IAutoMovieMotionHumanOperand<Instant>, { type: Companion }>,
  ): IAutoMovieMotionHumanAuthoring.IPartOutcome[] => {
    const prior: IAutoMovieMotionHumanAuthoring.IPartOutcome =
      prepareHumanOperand<Instant>(over, phases, source, operand, 0);
    if ("success" in prior && !prior.success) return [prior];
    const refusal: ReturnType<typeof check> = check(
      "success" in prior ? prior.value : prior,
    );
    if (refusal !== undefined)
      return ["success" in prior ? withContactWarnings(refusal, prior) : refusal];
    return publish<Instant>(context, phases, prior, next);
  };
};
