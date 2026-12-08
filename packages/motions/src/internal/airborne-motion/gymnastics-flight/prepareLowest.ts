import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { prepareHumanFloorRestHeight } from "../../floor-support/prepareHumanFloorRestHeight";

/**
 * Prepare this unchanged body's original lowest-point reading for all actual
 * postures in one touchdown search, without retaining a sample.
 * Parameter body: The fixed canonical body, rig and physical profile.
 * Returns: A reader of each current posture and optional synchronous FK/ROM
 * loans, returning the original lowest world height in metres.
 */
export function prepareLowest(
  body: IAutoMovieMotionHumanBody,
): (
  posture: IAutoMovieMotionHumanPosture,
  projection?: IAutoMovieMotionHumanPosture.Projection,
) => number {
  const rest: ReturnType<typeof prepareHumanFloorRestHeight> =
    prepareHumanFloorRestHeight(body);
  return (
    posture: IAutoMovieMotionHumanPosture,
    projection?: IAutoMovieMotionHumanPosture.Projection,
  ): number => posture.root.y - rest(posture, projection);
}
