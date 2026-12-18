import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCoupled,
  IAutoMovieMotionHumanPartReachArm,
} from "@automovie/interface";

import { AutoMovieMotionHumanReach } from "../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { performSupportWalk } from "./performSupportWalk";
import { supportWalkDrape } from "./supportWalkDrape";

/** Lay each arm over a helper's shoulders and walk between them. */
export function playSupportedWalk(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanCoupled.ISupportedWalk>,
): ReturnType<typeof performSupportWalk> {
  const { helper, second, duration }: IAutoMovieMotionHumanCoupled.ISupportedWalk =
    context.params;
  return performSupportWalk(
    context,
    "helped",
    { helped: context.subject, helper, second },
    duration,
    [
      AutoMovieMotionHumanReach.both({
        left: drape("left", helper),
        right: drape("right", second),
      }),
    ],
  );
}

/** One arm laid over a helper from the first step to the last. */
function drape(
  side: AutoMovieHumanSide,
  helper: string,
): IAutoMovieMotionHumanPartReachArm<"walk" | "start" | "end">["props"] {
  return {
    side,
    stages: [
      {
        type: "goal",
        goal: supportWalkDrape(side, helper),
        start: "walk",
        end: "end",
      },
    ],
    recourse: [],
  };
}
