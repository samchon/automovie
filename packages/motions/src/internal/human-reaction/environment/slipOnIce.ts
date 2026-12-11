import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanEntry } from "../../../authoring/AutoMovieMotionHumanEntry";
import { AutoMovieMotionHumanFoot } from "../../../authoring/AutoMovieMotionHumanFoot";
import { AutoMovieMotionHumanPhases } from "../../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanTrunk } from "../../../authoring/AutoMovieMotionHumanTrunk";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import type { AutoMovieMotionHumanReaction } from "../../../reaction/AutoMovieMotionHumanReaction";

/** Compose a bearing heel slide and a trunk recovery on an entered stance. */
export function slipOnIce(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanReaction.IIceSlip>,
): IAutoMovieMotionHumanPrepared {
  AutoMovieMotionHumanEntry.base(context, ["standing"]);
  AutoMovieMotionHumanEntry.planted(context);
  if (context.carrier !== undefined || context.entry.supports.some(({ support }) =>
    support.kind !== "ground" || support.frame !== undefined))
    throw new AutoMovieMotionHumanRefusal({
      kind: "base",
      axis: "support",
      value: "level ground",
      reason: "the slipping heel and opposite plant must enter on a stationary level floor",
      fix: "enter on level ground or use the command for the declared support frame",
    });

  const { side, travel, slip, recover, lean } = context.params;
  AutoMovieMotionHumanRefusal.Bound.above("travel", travel, 0, "m");
  AutoMovieMotionHumanRefusal.Bound.above("slip", slip, 0, "s");
  AutoMovieMotionHumanRefusal.Bound.above("recover", recover, 0, "s");
  const phases = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "slipped", length: slip, fixed: true },
      { name: "caught", length: recover, fixed: true },
    ],
    names: { end: "recovered" },
  });
  const base = AutoMovieMotionHumanBase.entered(context, { phases });
  const backward = AutoMovieMotionHumanTrunk.lean(context, {
    phases,
    start: "slipped",
    end: "recovered",
    rise: slip,
    fall: recover,
    toward: { type: "heading", azimuth: 180 },
    angle: lean,
    share: "spine",
  });
  const heel = AutoMovieMotionHumanFoot.slide(
    AutoMovieMotionHumanAuthoring.over(context, [base, backward]),
    {
      phases,
      side,
      start: "slipped",
      end: "caught",
      along: { x: 0, y: 0, z: travel },
      part: "heel",
    },
  );
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base,
    parts: [backward, heel],
    decisive: "slipped",
  });
}
