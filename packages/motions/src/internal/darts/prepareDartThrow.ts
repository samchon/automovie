import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanCustody,
  AutoMovieMotionHumanCut,
  AutoMovieMotionHumanEntry,
  AutoMovieMotionHumanHand,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanPose,
} from "../../authoring";
import type { AutoMovieMotionHumanDarts } from "../../sport/AutoMovieMotionHumanDarts";

/** Prepare the staged dart release from planted footing and the authored arm keys. */
export function prepareDartThrow(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanDarts.IThrow>,
): IAutoMovieMotionHumanPrepared {
  const { dart, side, board, flight, prepare, deliver, follow, recover } =
    context.params;
  const { ready, released, followed } = context.params;
  AutoMovieMotionHumanEntry.base(context, ["standing"]);
  AutoMovieMotionHumanEntry.planted(context);
  AutoMovieMotionHumanEntry.held(context, { prop: dart, side, axis: "dart" });
  const phases: IAutoMovieMotionHumanPhases<
    "start" | "prepare" | "ready" | "release" | "relax" | "end"
  > = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "prepare", length: prepare, fixed: true, event: false },
      { name: "ready", length: deliver, fixed: true },
      { name: "release", length: follow, fixed: true },
      { name: "relax", length: recover, fixed: true },
    ],
  });
  const base: IAutoMovieMotionHumanPreparedPart =
    AutoMovieMotionHumanBase.entered(context, { phases });
  const entry: IAutoMovieMotionHumanPosture = {
    ...context.entry.posture,
    limbs: {},
  };
  const arm: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanPose.keys(
    context,
    {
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
    },
  );
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base,
    parts: [
      arm,
      AutoMovieMotionHumanCustody.launch(
        AutoMovieMotionHumanAuthoring.over(context, [base, arm]),
        {
          phases,
          prop: dart,
          sides: [side],
          time: "release",
          aim: { type: "target", target: board, duration: flight },
        },
      ),
      AutoMovieMotionHumanHand.shape(context, {
        phases,
        side,
        shape: "flat",
        start: "release",
        end: "relax",
      }),
    ],
    decisive: "release",
    interrupts: DARTS_CUTS,
  });
}

/** Stand can take over when the throwing arm begins recovery. */
const DARTS_CUTS: IAutoMovieMotionHumanPrepared["interrupts"] =
  AutoMovieMotionHumanCut.table({
    rows: [{ target: "stand", window: "fromRelax", blend: "smooth" }],
  });
