import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanCustody,
  AutoMovieMotionHumanPhases,
} from "../../primitives/human/authoring";
import type {
  AutoMovieMotionHumanDarts,
} from "../../templates/activity/sport/AutoMovieMotionHumanDarts";
import { admitHumanEntryBase } from "../action-entry/admitHumanEntryBase";
import { admitHumanEntryHeld } from "../action-entry/admitHumanEntryHeld";
import { admitHumanEntryPlanted } from "../action-entry/admitHumanEntryPlanted";
import { prepareHumanBaseWithTail } from "../part-composition/prepareHumanBaseWithTail";
import { prepareHumanBaseWithPart } from "../part-composition/prepareHumanBaseWithPart";
import { prepareHumanBaseWithParts } from "../part-composition/prepareHumanBaseWithParts";
import { withContactWarnings } from "../partner-contact/withContactWarnings";
import { poseKeysResult } from "../pose/poseKeysResult";
import { prepareReleaseHand } from "../throwing/prepareReleaseHand";
import { DARTS_CUTS } from "./prepare-dart-throw/DARTS_CUTS";

/** Prepare the staged dart release from planted footing and the authored arm keys. */
export function prepareDartThrow(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanDarts.IThrow>,
): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> {
  const { dart, side, board, flight, prepare, deliver, follow, recover }: AutoMovieMotionHumanDarts.IThrow =
    context.params;
  const { ready, released, followed }: AutoMovieMotionHumanDarts.IThrow = context.params;
  const stance: ReturnType<typeof admitHumanEntryBase> = admitHumanEntryBase(
    context,
    ["standing"],
  );
  if (!stance.success) return stance;
  const planted: ReturnType<typeof admitHumanEntryPlanted> = admitHumanEntryPlanted(
    context,
  );
  if (!planted.success) return planted;
  const held: ReturnType<typeof admitHumanEntryHeld> = admitHumanEntryHeld(
    context,
    { prop: dart, side, axis: "dart" },
  );
  if (!held.success) return held;
  type Phase = "prepare" | "ready" | "release" | "relax";
  const clock: ReturnType<typeof AutoMovieMotionHumanPhases.sequenceResult<Phase>> = AutoMovieMotionHumanPhases.sequenceResult<Phase>(
    context,
    {
      phases: [
        { name: "prepare", length: prepare, fixed: true, event: false },
        { name: "ready", length: deliver, fixed: true },
        { name: "release", length: follow, fixed: true },
        { name: "relax", length: recover, fixed: true },
      ],
    },
  );
  if (!clock.success) return clock;
  const phases: IAutoMovieMotionHumanPhases<Phase | "start" | "end"> = clock.value;
  const base: IAutoMovieMotionHumanPreparedPart =
    AutoMovieMotionHumanBase.entered(context, { phases });
  const entry: IAutoMovieMotionHumanPosture = {
    ...context.entry.posture,
    limbs: {},
  };
  const arm: ReturnType<typeof poseKeysResult> = poseKeysResult(context, {
    phases,
    channels: [`${side}Arm`],
    keys: [
      { time: "start", posture: entry },
      {
        time: "ready",
        posture: { ...entry, joints: { ...entry.joints, ...ready } },
      },
      {
        time: "release",
        posture: { ...entry, joints: { ...entry.joints, ...released } },
      },
      {
        time: "relax",
        posture: { ...entry, joints: { ...entry.joints, ...followed } },
      },
      { time: "end", posture: entry },
    ],
  });
  if (!arm.success)
    return withContactWarnings(prepareHumanBaseWithPart(context, {
      clocks: [phases], parts: [base, arm],
    }), clock);
  const launch: ReturnType<typeof AutoMovieMotionHumanCustody.prepareLaunch> =
    AutoMovieMotionHumanCustody.prepareLaunch(
      AutoMovieMotionHumanAuthoring.over(context, [base, arm.value]),
      {
        phases,
        prop: dart,
        sides: [side],
        time: "release",
        aim: { type: "target", target: board, duration: flight },
      },
    );
  if (!launch.success)
    return withContactWarnings(prepareHumanBaseWithParts(context, {
      clocks: [phases], parts: [base, arm, launch],
    }), clock);
  return withContactWarnings(prepareHumanBaseWithTail(context, {
    clocks: [phases],
    parts: [base],
    tails: [[
      arm,
      ...prepareReleaseHand(context, {
        phases,
        side,
        shape: "flat",
        start: "release",
        end: "relax",
      }, launch),
    ]],
    decisive: "release",
    interrupts: DARTS_CUTS,
  }), clock);
}
