import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

import type { AutoMovieMotionHumanAuthoring } from "../../../primitives/human/authoring/pose/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanPhases } from "../../../primitives/human/authoring/timing/AutoMovieMotionHumanPhases";
import type { AutoMovieMotionHumanReaction } from "../../../templates/expression/reaction/AutoMovieMotionHumanReaction";
import { admitHumanEntryBase } from "../../action-entry/admitHumanEntryBase";
import { admitHumanEntryPlanted } from "../../action-entry/admitHumanEntryPlanted";
import { admitHumanNumericRange } from "../../human-refusal-diagnostics/admitHumanNumericRange";
import { humanValidationFailure } from "../../human-refusal-diagnostics/humanValidationFailure";
import { prepareFootSlide } from "../../motion-compiler/composition/prepareFootSlide";

/** Compose a bearing heel slide and a trunk recovery on an entered stance. */
export function slipOnIce(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanReaction.IIceSlip>,
): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> {
  const standing: ReturnType<typeof admitHumanEntryBase> = admitHumanEntryBase(
    context,
    ["standing"],
  );
  if (!standing.success) return standing;
  const planted: ReturnType<typeof admitHumanEntryPlanted> = admitHumanEntryPlanted(
    context,
  );
  if (!planted.success) return planted;
  if (context.carrier !== undefined || context.entry.supports.some((
    { support }: (typeof context.entry.supports)[number],
  ): boolean =>
    support.kind !== "ground" || support.frame !== undefined))
    return humanValidationFailure(context, [{
      kind: "base",
      axis: "support",
      value: "level ground",
      reason: "the slipping heel and opposite plant must enter on a stationary level floor",
      fix: "enter on level ground or use the command for the declared support frame",
    }]);

  const { side, travel, slip, recover, lean }: typeof context.params = context.params;
  for (const [axis, value, unit] of [
    ["travel", travel, "m"],
    ["slip", slip, "s"],
    ["recover", recover, "s"],
  ] as const) {
    const admitted: ReturnType<typeof admitHumanNumericRange> = admitHumanNumericRange(
      axis,
      value,
      {
        kind: "range",
        minimum: 0,
        maximum: null,
        unit,
        open: "minimum",
      },
    );
    if (!admitted.success)
      return humanValidationFailure(context, admitted.errors);
  }
  const clock: ReturnType<typeof AutoMovieMotionHumanPhases.sequenceResult<"slipped" | "caught", "recovered">> = AutoMovieMotionHumanPhases.sequenceResult(
    context,
    {
      phases: [
        { name: "slipped", length: slip, fixed: true },
        { name: "caught", length: recover, fixed: true },
      ],
      names: { end: "recovered" },
    },
  );
  if (!clock.success) return clock;
  return prepareFootSlide(
    context,
    clock,
    {
      start: "slipped",
      end: "recovered",
      rise: slip,
      fall: recover,
      toward: { type: "heading", azimuth: 180 },
      angle: lean,
      share: "spine",
    },
    {
      side,
      start: "slipped",
      end: "caught",
      along: { x: 0, y: 0, z: travel },
      part: "heel",
    },
    "slipped",
  );
}
