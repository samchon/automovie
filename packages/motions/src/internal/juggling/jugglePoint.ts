import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieVector3,
  AutoMovieHumanSide,
} from "@automovie/interface";

import { JUGGLE_HANDS } from "./JUGGLE_HANDS";
import { prepareHumanFramePoint } from "../../posture/internal/prepareHumanFramePoint";

/**
 * A hand's point in the juggler's frame, moved in or out by a share of the
 * hands' spacing.
 */
export function jugglePoint(
  body: IAutoMovieMotionHumanBody,
  root: IAutoMovieVector3,
  yaw: number,
  side: AutoMovieHumanSide,
  out: number,
): IAutoMovieVector3 {
  const s: number = body.measure.stature;
  const x: number = (side === "left" ? 1 : -1) * JUGGLE_HANDS.x * s * (1 + out);
  return prepareHumanFramePoint({ origin: root, yaw })({
    x,
    y: JUGGLE_HANDS.y * s,
    z: JUGGLE_HANDS.z * s,
  });
}
