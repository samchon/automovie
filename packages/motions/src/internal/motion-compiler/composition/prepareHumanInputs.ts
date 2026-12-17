import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPartInputs,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";

import { refuseHumanMotion } from "../../human-refusal-diagnostics/refuseHumanMotion";
import type { HumanSlot } from "./HumanSlot";
import { admitsHumanSlots } from "./admitsHumanSlots";
import { prepareHumanGroupContext } from "./prepareHumanGroupContext";
import { prepareHumanOperand } from "./prepareHumanOperand";

/**
 * Prepare every operation an occurrence supplies for one place, in order.
 * A refused layer beneath suppresses the whole place without reading it.
 */
export function prepareHumanInputs<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  phases: IAutoMovieMotionHumanPhases<Instant>,
  part: IAutoMovieMotionHumanPartInputs,
  inputs: readonly IAutoMovieMotionHumanOperand<Instant>[] | undefined,
  base: IAutoMovieMotionHumanAuthoring.IPartOutcome,
  prior: readonly HumanSlot[],
): readonly IAutoMovieMotionHumanAuthoring.IPartOutcome[] | undefined {
  if (part.over !== undefined && !admitsHumanSlots(part.over, base, prior))
    return undefined;
  if (inputs === undefined)
    return [
      refuseHumanMotion(
        {
          kind: "parameter",
          axis: `groups[${part.index}]`,
          value: part.index,
          reason: "the binding supplies no group at this index",
          fix: "supply the group, empty when the occurrence adds no operation",
        },
        context.offset,
      ),
    ];
  if (inputs.length === 0) return [];
  const layered: IAutoMovieMotionHumanActionContext =
    part.over === undefined
      ? context
      : prepareHumanGroupContext(context, base, prior, part.over);
  return inputs.map(
    (
      operand: IAutoMovieMotionHumanOperand<Instant>,
      i: number,
    ): IAutoMovieMotionHumanAuthoring.IPartOutcome =>
      prepareHumanOperand(
        layered,
        phases,
        operand.type,
        operand,
        i,
        part.index,
      ),
  );
}
