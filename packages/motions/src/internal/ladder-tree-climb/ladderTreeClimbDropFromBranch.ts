import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanEntry,
  AutoMovieMotionHumanPhases,
} from "../../authoring/index";
import type { AutoMovieMotionHumanLadderTreeClimb } from "../../climbing/AutoMovieMotionHumanLadderTreeClimb";
import { HumanMotionBound } from "../human-refusal-diagnostics/HumanMotionBound";
import { readHumanValidation } from "../human-refusal-diagnostics/readHumanValidation";

/**
 * Release a branch hang and descend to the floor on a vertical wire route.
 */
export function ladderTreeClimbDropFromBranch(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanLadderTreeClimb.IBranchDrop>,
): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> {
  const prepared: ReturnType<typeof readHumanValidation<ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult>>> =
    readHumanValidation(context, (): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> => prepare(context));
  return prepared.success ? prepared.value : prepared;
}

function prepare(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanLadderTreeClimb.IBranchDrop>,
): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> {
  AutoMovieMotionHumanEntry.base(context, ["hanging"]);
  const { holdSeconds, dropSeconds, landingRootHeight }: AutoMovieMotionHumanLadderTreeClimb.IBranchDrop =
    context.params;
  HumanMotionBound.least("holdSeconds", holdSeconds, 0, "s");
  HumanMotionBound.above("dropSeconds", dropSeconds, 0, "s");
  const root: IAutoMovieVector3 =
    context.entry.pose.root?.translation ?? context.entry.posture.root;
  HumanMotionBound.above(
    "entry.root.y",
    root.y,
    landingRootHeight,
    "m",
  );
  const phases: IAutoMovieMotionHumanPhases<"start" | "hold" | "drop" | "end"> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "hold", length: holdSeconds, fixed: true, event: false },
        { name: "drop", length: dropSeconds, fixed: true, event: false },
      ],
    });
  return AutoMovieMotionHumanAuthoring.prepareResult(context, {
    phases,
    base: AutoMovieMotionHumanBase.fly(context, {
      phases,
      route: [root, { ...root, y: landingRootHeight }],
      start: "drop",
      end: "end",
      land: true,
    }),
    parts: [],
    decisive: "release",
  });
}
