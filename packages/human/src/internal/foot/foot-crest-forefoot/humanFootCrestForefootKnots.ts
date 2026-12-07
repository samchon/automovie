import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanFootFrame,
} from "@automovie/interface";

import { HUMAN_FOOT_CREST_FOREFOOT_KNOTS } from "./HUMAN_FOOT_CREST_FOREFOOT_KNOTS";

/**
 * The region's knots as world points, front to back.
 *
 * @param frame The foot's frame.
 */
export function humanFootCrestForefootKnots(
  frame: IAutoMovieHumanFootFrame.IFrame,
): AutoMovieVector3Tuple[] {
  return HUMAN_FOOT_CREST_FOREFOOT_KNOTS.map(
    (q: readonly [number, number, number]): AutoMovieVector3Tuple =>
      frame.at(q[0], q[1], q[2] * frame.L),
  );
}
