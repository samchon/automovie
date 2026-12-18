import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPartTraceAlong,
  IAutoMovieResult,
} from "@automovie/interface";

import { refuseHumanMotion } from "../../human-refusal-diagnostics/refuseHumanMotion";
import { readHumanNumericDefault } from "../../reach-placement/readHumanNumericDefault";
import { settleHumanNumber } from "../../seeded-variation/settleHumanNumber";
import { humanTraceLimits } from "../../trace-placement/humanTraceLimits";
import { humanTracePathLayout } from "../../trace-timing/humanTracePathLayout";
import { humanTracePathLength } from "../../trace-timing/humanTracePathLength";
import { humanTracePathTime } from "../../trace-timing/humanTracePathTime";
import type { IHumanOperationTiming } from "./IHumanOperationTiming";

/**
 * Time a path at its pace, and never faster than the hand can follow it.
 *
 * Without a pace the path takes the hand's least time.
 *
 * @param axis The operand's address; empty for a direct call, whose pace is
 *   reported at `speed`.
 */
export function timeHumanTrace(
  context: IAutoMovieMotionHumanActionContext,
  axis: string,
  { path, frame, speed }: Pick<
    IAutoMovieMotionHumanPartTraceAlong["props"],
    "path" | "frame" | "speed"
  >,
): IAutoMovieResult<IHumanOperationTiming, IAutoMovieMotionError, null> {
  const at: string = axis === "" ? "speed" : `${axis}.speed`;
  const pace: ReturnType<typeof settleHumanNumber> | undefined =
    speed === undefined
      ? undefined
      : settleHumanNumber(context, at, speed);
  if (pace?.success === false) return pace;
  if (pace !== undefined && !(pace.value.value > 0))
    return refuseHumanMotion({
      performer: context.subject,
      kind: "parameter",
      axis: at,
      value: pace.value.value,
      reason: `a path is traced at a positive pace, and this one is ${pace.value.value} m/s`,
      fix: "give the pace in metres per second",
    }, context.offset);
  const layout: ReturnType<typeof humanTracePathLayout> = humanTracePathLayout(
    context,
    path,
    frame,
  );
  if (!layout.success) return layout;
  const least: number = humanTracePathTime(
    layout.value,
    humanTraceLimits(context).limit,
    readHumanNumericDefault(context, "contact.touch").value,
  ).end;
  return {
    ...layout,
    value: {
      seconds:
        pace === undefined
          ? least
          : Math.max(humanTracePathLength(layout.value) / pace.value.value, least),
      events: [],
      uses: pace?.value.uses ?? [],
    },
  };
}
