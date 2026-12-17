import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanEach,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";

import { refuseHumanMotion } from "../../human-refusal-diagnostics/refuseHumanMotion";
import { prepareHumanGroupContext } from "./prepareHumanGroupContext";
import { prepareHumanOperand } from "./prepareHumanOperand";

/** Read a reached group once. Publish every outcome, including independent later refusals. */
export function appendHumanGroup<Instant extends string>(
  outcomes: IAutoMovieMotionHumanAuthoring.IPartOutcome[],
  context: IAutoMovieMotionHumanActionContext,
  phases: IAutoMovieMotionHumanPhases<Instant>,
  each: IAutoMovieMotionHumanEach,
  inputs: readonly IAutoMovieMotionHumanOperand<Instant>[] | undefined,
  base?: IAutoMovieMotionHumanAuthoring.IPartOutcome,
  prior: readonly (IAutoMovieMotionHumanAuthoring.IPartOutcome | undefined)[] = outcomes,
): void {
  const length: number | undefined = inputs?.length;
  if (length === 0) return;
  const width: number = each.operations.length;
  if (inputs === undefined || length === undefined || length % width !== 0) {
    outcomes.push(
      refuseHumanMotion(
        {
          kind: "parameter",
          axis: `groups[${each.index}]`,
          value: length,
          reason: "the binding supplies no group or an incomplete row",
          fix: `supply zero or more complete rows of ${width} operation(s)`,
        },
        context.offset,
      ),
    );
    return;
  }
  // Admission forbids layers before the base. Only a complete row needs
  // its prerequisites' payloads, shared by all subsequent rows.
  if (each.over !== undefined && base !== undefined)
    context = prepareHumanGroupContext(context, base, prior, each.over);
  for (let row: number = 0; row < length; row += width)
    for (let column: number = 0; column < width; ++column) {
      const index: number = row + column;
      outcomes.push(
        prepareHumanOperand(
          context,
          phases,
          each.operations[column]!,
          inputs[index],
          index,
          each.index,
        ),
      );
    }
}
