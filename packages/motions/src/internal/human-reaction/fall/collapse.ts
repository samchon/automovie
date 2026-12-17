import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCollapse,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanVariation,
} from "@automovie/interface";

import type {
  AutoMovieMotionHumanAuthoring,
} from "../../../primitives/human/authoring/pose/AutoMovieMotionHumanAuthoring";
import {
  AutoMovieMotionHumanPhases,
} from "../../../primitives/human/authoring/timing/AutoMovieMotionHumanPhases";
import {
  AutoMovieMotionHumanVariation,
} from "../../../primitives/human/authoring/variation/AutoMovieMotionHumanVariation";
import { defineHumanCuts } from "../../action-cuts/defineHumanCuts";
import { prepareHumanPart } from "../../action-preparation/prepareHumanPart";
import { admitHumanNumericRange } from "../../human-refusal-diagnostics/admitHumanNumericRange";
import { withContactWarnings } from "../../partner-contact/withContactWarnings";
import { COLLAPSE_FALL } from "./collapse/COLLAPSE_FALL";
import { COLLAPSE_FALL_BRACED } from "./collapse/COLLAPSE_FALL_BRACED";
import { COLLAPSE_FALL_SAGGING } from "./collapse/COLLAPSE_FALL_SAGGING";
import { COLLAPSE_FALL_SAGGING_BRACED } from "./collapse/COLLAPSE_FALL_SAGGING_BRACED";
import { COLLAPSE_FOLD } from "./collapse/COLLAPSE_FOLD";
import { COLLAPSE_FOLD_SAGGING } from "./collapse/COLLAPSE_FOLD_SAGGING";
import type { CollapseInstant } from "./collapse/CollapseInstant";
import type { CollapsePlan } from "./collapse/CollapsePlan";
import { HANDS } from "./collapse/HANDS";
import { LANDED } from "./collapse/LANDED";
import { SAG } from "./collapse/SAG";
import { SETTLE } from "./collapse/SETTLE";
import { SIZE } from "./collapse/SIZE";
import { away } from "./collapse/away";
import { braced } from "./collapse/braced";
import { folded } from "./collapse/folded";
import { route } from "./collapse/route";

/**
 * A collapse's act: the sag, the fall along the direction's route, the hold.
 *
 * The arms protect the fall onto the floor, and the body is then held down.
 *
 * @param context The authored direction, tone, side, target, sag and hold.
 * @returns The act.
 * Refuses a negative sag or hold.
 */
export function collapse(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanCollapse.IParams>,
): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> {
  const p: IAutoMovieMotionHumanCollapse.IParams = context.params;
  const direction: IAutoMovieMotionHumanCollapse.Direction =
    p.direction ?? "forward";
  const sag: number = p.sag ?? 0;
  const hold: number = p.hold ?? 1;
  for (const [axis, duration] of [
    ["sag", sag],
    ["hold", hold],
  ] as const) {
    const admitted: ReturnType<typeof admitHumanNumericRange> = admitHumanNumericRange(
      axis,
      duration,
      {
        kind: "range",
        minimum: 0,
        maximum: null,
        unit: "s",
      },
    );
    if (!admitted.success) return admitted;
  }
  const clock: ReturnType<typeof AutoMovieMotionHumanPhases.sequenceResult<CollapseInstant, "stroke">> =
    AutoMovieMotionHumanPhases.sequenceResult(context, {
      names: { knees: "stroke" },
      phases: [
        { name: "sagging", length: sag, event: false },
        {
          name: "sag",
          length: { type: "range", range: LANDED },
          fixed: true,
        },
        {
          name: "knees",
          length: { type: "range", range: HANDS },
          fixed: true,
        },
        {
          name: "hands",
          length: { type: "range", range: SETTLE },
          fixed: true,
          event: false,
        },
        { name: "down", length: hold, still: true },
      ],
    });
  if (!clock.success) return clock;
  const phases: IAutoMovieMotionHumanPhases<CollapseInstant> = clock.value;
  const directed: ReturnType<typeof away> = p.side === undefined
    ? away(context)
    : { success: true, value: p.side };
  if (!directed.success) return withContactWarnings(directed, clock);
  const side: AutoMovieHumanSide = directed.value;
  const size: IAutoMovieMotionHumanVariation.IQuantified =
    AutoMovieMotionHumanVariation.quantity(context, { range: SIZE });
  const crouched: boolean = sag > 0;
  const braces: boolean = (p.tone ??
    "limp") === "protective" &&
    direction !== "inPlace";
  const operands: IAutoMovieMotionHumanOperand<CollapseInstant>[] = [
    ...(direction === "inPlace"
      ? []
      : [{
          type: "lieDown",
          props: { start: "sag", route: route(direction, side) },
        } as const]),
    ...(crouched
      ? [{
          type: "trunkCrouch",
          props: {
            start: "start",
            end: "knees",
            rise: phases.time("sag"),
            fall: phases.time("knees") - phases.time("sag"),
            depth: {
              type: "knee",
              degrees: SAG.knee * size.value,
              heels: "flat",
            },
            pitch: SAG.pitch * size.value,
          },
        } as const]
      : []),
    ...(direction === "inPlace"
      ? [{ type: "poseKeys", props: folded(context) } as const]
      : braces
        ? [{ type: "add", props: braced(phases, direction, side, size.value) } as const]
        : []),
  ];
  const plan: CollapsePlan = direction === "inPlace"
    ? crouched
      ? COLLAPSE_FOLD_SAGGING
      : COLLAPSE_FOLD
    : crouched
      ? braces
        ? COLLAPSE_FALL_SAGGING_BRACED
        : COLLAPSE_FALL_SAGGING
      : braces
        ? COLLAPSE_FALL_BRACED
        : COLLAPSE_FALL;
  return withContactWarnings(plan(context, {
    clocks: [phases],
    parts: [prepareHumanPart({ variations: [size.use] })],
    operands,
    accepts: defineHumanCuts({
      rows: [{ target: "any", window: "anytime", blend: "reflex" }],
    }),
    // Final assembly reads the window's end after the base.
    get physicalWindow(): { start: number; end: number } {
      return { start: 0, end: phases.time("down") };
    },
  }), clock, directed);
}
