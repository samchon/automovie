import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../../primitives/human/authoring/pose/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanFoot } from "../../../primitives/human/authoring/foot/AutoMovieMotionHumanFoot";
import { AutoMovieMotionHumanPhases } from "../../../primitives/human/authoring/timing/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanTrunk } from "../../../primitives/human/authoring/pose/AutoMovieMotionHumanTrunk";
import type { AutoMovieMotionHumanReaction } from "../../../templates/expression/reaction/AutoMovieMotionHumanReaction";
import { admitHumanEntryBase } from "../../action-entry/admitHumanEntryBase";
import { admitHumanEntryPlanted } from "../../action-entry/admitHumanEntryPlanted";
import { admitHumanNumericRange } from "../../human-refusal-diagnostics/admitHumanNumericRange";
import { humanValidationFailure } from "../../human-refusal-diagnostics/humanValidationFailure";
import { withContactWarnings } from "../../partner-contact/withContactWarnings";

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
  if (context.carrier !== undefined || context.entry.supports.some(({ support }: (typeof context.entry.supports)[number]): boolean =>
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
    if (!admitted.success) return humanValidationFailure(context, admitted.errors);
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
  const phases: typeof clock.value = clock.value;
  const base: ReturnType<typeof AutoMovieMotionHumanBase.entered> = AutoMovieMotionHumanBase.entered(
    context,
    { phases },
  );
  const backward: ReturnType<typeof AutoMovieMotionHumanTrunk.lean<string>> = AutoMovieMotionHumanTrunk.lean(
    context,
    {
      phases,
      start: "slipped",
      end: "recovered",
      rise: slip,
      fall: recover,
      toward: { type: "heading", azimuth: 180 },
      angle: lean,
      share: "spine",
    },
  );
  if (!backward.success) return withContactWarnings(AutoMovieMotionHumanAuthoring.prepareResult(context, { phases, base, parts: [backward] }), clock);
  const heel: ReturnType<typeof AutoMovieMotionHumanFoot.slide<string>> = AutoMovieMotionHumanFoot.slide(
    AutoMovieMotionHumanAuthoring.over(context, [base, backward.value]),
    {
      phases,
      side,
      start: "slipped",
      end: "caught",
      along: { x: 0, y: 0, z: travel },
      part: "heel",
    },
  );
  // Composition releases the base plants under the lean's leg tracks.
  // Only the other leg keeps the lean's plant once the slide takes over.
  const leanPart: IAutoMovieMotionHumanPreparedPart = heel.success
    ? {
        ...backward.value,
        contacts: backward.value.contacts.filter(
          (contact: IAutoMovieMotionHumanPreparedContact): boolean =>
            contact.part !== `${side}Foot` || contact.kind !== "plant",
        ),
      }
    : backward.value;
  return AutoMovieMotionHumanAuthoring.prepareResult(context, {
    phases,
    base: { ...clock, value: base },
    parts: [{ ...backward, value: leanPart }, heel],
    decisive: "slipped",
  });
}
