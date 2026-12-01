import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanPlacedGirdle } from "./humanPlacedGirdle";

/*
 * The trunk's forward pitch at which the shoulders stand a given height above
 * the hips.
 * Parameter body: The body.
 * Parameter rise: The shoulders' height above the hips, metres; negative when the
 * hips stand higher.
 * Returns: Degrees: 0 near the standing trunk, 90 near the level one, more
 * with the hips above the shoulders. A rise past the trunk's length gives
 * the pitch of the nearest end.
 */
export function humanPlacedPitch(
  body: Pick<IAutoMovieMotionHumanBody, "rest">,
  rise: number,
): number {
  const d: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    humanPlacedGirdle(body),
    body.rest[AutoMovieEngineBoneIndex.hips]!,
  );
  const length: number = Math.hypot(d.y, d.z);
  return (
    ((Math.acos(Math.min(1, Math.max(-1, rise / length))) -
      Math.atan2(d.z, d.y)) *
      180) /
    Math.PI
  );
}
