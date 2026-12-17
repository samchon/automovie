import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieMotionHumanPhases } from "../../primitives/human/authoring/index";
import type { AutoMovieMotionHumanMovingSupport } from "../../templates/carrier/AutoMovieMotionHumanMovingSupport";
import { admitHumanNumericRange } from "../human-refusal-diagnostics/admitHumanNumericRange";
import { TRANSFER_CUTS } from "./TRANSFER_CUTS";
import { prepareSupportTransfer } from "./prepareSupportTransfer";

/**
 * Step onto or off a moving deck while remaining upright.
 */
export function movingSupportSupportTransfer(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanMovingSupport.ITransfer>,
): IAutoMovieResult<IAutoMovieMotionHumanPrepared, IAutoMovieMotionError, IAutoMovieMotionHumanPrepared | null> {
  const { approach, transfer, settle, ...destinations }: AutoMovieMotionHumanMovingSupport.ITransfer =
    context.params;
  const settled: IAutoMovieResult<number, IAutoMovieMotionError, null> = admitHumanNumericRange(
    "settle",
    settle,
    {
      kind: "range",
      minimum: 0,
      maximum: null,
      open: "minimum",
      unit: "s",
    },
  );
  if (!settled.success) return settled;
  const clock: ReturnType<typeof AutoMovieMotionHumanPhases.sequenceResult<"lift" | "lead" | "boarded">> = AutoMovieMotionHumanPhases.sequenceResult(
    context,
    {
      phases: [
        { name: "lift", length: approach, fixed: true, event: false },
        { name: "lead", length: transfer, fixed: true, event: false },
        {
          name: "boarded",
          length: settled.value,
          fixed: true,
          event: false,
        },
      ],
    },
  );
  if (!clock.success) return clock;
  const phases: IAutoMovieMotionHumanPhases<"start" | "lift" | "lead" | "boarded" | "end"> = clock.value;
  return prepareSupportTransfer(
    context,
    phases,
    { ...destinations, start: "lift", time: "lead", end: "boarded" },
    clock.warnings,
    { interrupts: TRANSFER_CUTS },
  );
}
