import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanSelfAction,
} from "@automovie/interface";

import type { AutoMovieMotionHumanAuthoring } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanAuthoring";
import { admitHumanNumericRange } from "../human-refusal-diagnostics/admitHumanNumericRange";
import { raiseSelfAction } from "./self-action/raiseSelfAction";
import { rollSelfAction } from "./self-action/rollSelfAction";
import { SELF_ACTION_RAISES } from "./self-action/SELF_ACTION_RAISES";

/**
 * A whole-body self action while standing (`IAutoMovieMotionHumanSelfAction`).
 *
 * A neck or shoulder roll circles its joints over the entry posture: each
 * orbit uses a quarter of the default clinical flexion and abduction ranges,
 * the historical self action's provisional excursion, two one-second orbits
 * by default, their peaks varied by the repeat command inside the roll window.
 *
 * A stretch, a victory and a fist pump raise the arm to a place by its own
 * shoulder (`SELF_ACTION_RAISES`) over the free-space transport of the hand's
 * travel at the performer's skill, hold it, and lower it in the same time; the
 * two arms of a stretch or a victory are planned together, each on its own
 * side, and sweep up and down through the arm held level at the shoulder's
 * height halfway. The stretch rises and comes down each over a share of a
 * yawn's length (the defaults keys `selfAction.yawnRise` and
 * `selfAction.yawn`), or the transport when longer, and holds for the rest, at
 * least the brief pause; victory holds its
 * fists for the long pause; the pump's fist drops a fifth of the arm, scaled by
 * the manner's extent, and rises again `count` times, one beat each, on the
 * dominant hand unless `hand` names one. A cut to stand or gesture opens at
 * recovery.
 *
 * @param context The entry posture and the selected action.
 * @returns The window, stroke cues and recovery cut, or the findings from
 *   admitting the count, timing, orbit or reach.
 */
export function planHumanSelfAction(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSelfAction.IParams>,
): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> {
  const { kind, manner }: IAutoMovieMotionHumanSelfAction.IParams = context.params;
  const rolling: boolean = kind === "neckRoll" || kind === "shoulderRoll";
  const pump: boolean = kind === "fistPump";
  const count: ReturnType<typeof admitHumanNumericRange> = admitHumanNumericRange(
    "count",
    context.params.count ?? (rolling ? 2 : pump ? 3 : 1),
    {
      kind: "range",
      minimum: 1,
      maximum: null,
      unit: "",
      whole: true,
    },
  );
  if (!count.success) return count;
  if (kind === "neckRoll" || kind === "shoulderRoll")
    return rollSelfAction(context, kind, manner, count.value);
  return raiseSelfAction(context, SELF_ACTION_RAISES[kind], pump, count.value);
}
