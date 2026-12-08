import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanDanceTrajectory,
} from "@automovie/interface";

import type { IDanceFootworkFoot } from "./IDanceFootworkFoot";
import { danceFootworkFoot } from "./danceFootworkFoot";

/** Prepare the same feet for the hips reader and the composed motion. */
export function prepareDanceFootworkFeet(
  body: IAutoMovieMotionHumanBody,
  trajectory: Pick<
    IAutoMovieMotionHumanDanceTrajectory,
    "end" | "left" | "right"
  >,
  support: IAutoMovieMotionHumanContactWindow["support"],
): Readonly<Record<AutoMovieHumanSide, IDanceFootworkFoot>> {
  return {
    left: danceFootworkFoot(
      body,
      "left",
      trajectory.left,
      trajectory.end,
      support,
    ),
    right: danceFootworkFoot(
      body,
      "right",
      trajectory.right,
      trajectory.end,
      support,
    ),
  };
}
