import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanPrepared, IAutoMovieVector3, IAutoMovieMotionHumanPhases } from "@automovie/interface";
import { AutoMovieMotionHumanEntry, AutoMovieMotionHumanPhases, AutoMovieMotionHumanAuthoring, AutoMovieMotionHumanBase } from "../../authoring/index";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

import type { AutoMovieMotionHumanLadderTreeClimb } from "../../climbing/AutoMovieMotionHumanLadderTreeClimb";

/**
 * Release a branch hang and descend to the floor on a vertical wire route.
 */
export function ladderTreeClimbDropFromBranch(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanLadderTreeClimb.IBranchDrop>,
): IAutoMovieMotionHumanPrepared {
  AutoMovieMotionHumanEntry.base(context, ["hanging"]);
  const { holdSeconds, dropSeconds, landingRootHeight }: AutoMovieMotionHumanLadderTreeClimb.IBranchDrop =
    context.params;
  AutoMovieMotionHumanRefusal.Bound.least("holdSeconds", holdSeconds, 0, "s");
  AutoMovieMotionHumanRefusal.Bound.above("dropSeconds", dropSeconds, 0, "s");
  const root: IAutoMovieVector3 =
    context.entry.pose.root?.translation ?? context.entry.posture.root;
  AutoMovieMotionHumanRefusal.Bound.above(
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
