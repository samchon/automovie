import { AutoMovieEngineMath } from "@automovie/engine";

import type { IHumanFootHeadingPitch } from "../../posture/internal/IHumanFootHeadingPitch";
import { WALK_REACH_HEEL_UP } from "./WALK_REACH_HEEL_UP";
import { WALK_REACH_TWIST } from "./WALK_REACH_TWIST";

/*
 * The requested toe rotation after consuming the available hip twist.
 */
export function walkReachPivot(
  planned: number,
  direction: IHumanFootHeadingPitch,
): number {
  const off: number = AutoMovieEngineMath.wrapDegrees(
    planned - direction.heading,
  );
  const excess: number =
    Math.abs(off) > WALK_REACH_TWIST
      ? off - Math.sign(off) * WALK_REACH_TWIST
      : 0;
  return excess * Math.min(1, Math.max(0, -direction.pitch / WALK_REACH_HEEL_UP));
}
