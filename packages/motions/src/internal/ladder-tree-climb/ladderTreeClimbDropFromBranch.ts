import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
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

/**
 * Release a branch hang and descend to the floor on a vertical wire route.
 */
export function ladderTreeClimbDropFromBranch(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanLadderTreeClimb.IBranchDrop>,
): IAutoMovieMotionHumanPrepared {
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
  return AutoMovieMotionHumanAuthoring.prepare(context, {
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
