import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanPlacedGirdle } from "./humanPlacedGirdle";

/**
 * The trunk's forward pitch at which the shoulders stand a given height above
 * the hips.
 * Parameter body: The body.
 * Returns: The reader of the degrees, 0 near the standing trunk, 90 near the
 * level one, more with the hips above the shoulders, from the shoulders' height
 * above the hips, metres, negative when the hips stand higher. A rise past the
 * trunk's length gives the pitch of the nearest end.
 */
export function prepareHumanPlacedPitch(
  body: Pick<IAutoMovieMotionHumanBody, "rest">,
): (rise: number) => number {
  const d: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    humanPlacedGirdle(body),
    body.rest[AutoMovieEngineBoneIndex.hips]!,
  );
  const length: number = Math.hypot(d.y, d.z);
  const rest: number = Math.atan2(d.z, d.y);
  return (rise: number): number =>
    ((Math.acos(Math.min(1, Math.max(-1, rise / length))) - rest) * 180) /
    Math.PI;
}
