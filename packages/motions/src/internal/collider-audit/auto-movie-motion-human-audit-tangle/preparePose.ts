import type {
  IAutoMovieMotionHumanAuditTangle,
  IAutoMovieMotionHumanBody,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { prepareHumanColliderPlacement } from "../../collider-placement/prepareHumanColliderPlacement";
import type { IAutoMovieMotionHumanAuditExemption } from "../../human-motion-verdict/IAutoMovieMotionHumanAuditExemption";
import type { IReading as IAutoMovieMotionHumanAuditTangleMarginReading } from "../auto-movie-motion-human-audit-tangle-margin/IReading";
import { prepareWithin as autoMovieMotionHumanAuditTangleMarginPrepareWithin } from "../auto-movie-motion-human-audit-tangle-margin/prepareWithin";

/**
 * Prepare every pair of segments that pass into each other in one pose.
 *
 * @param body The body.
 * @param exempt The declared contacts not to read, or to read only beyond a
 *   depth.
 * @returns The reader of the pairs on the body's displayed bones, each once,
 *   with the deeper direction.
 */
export function preparePose(
  body: IAutoMovieMotionHumanBody,
  exempt: readonly IAutoMovieMotionHumanAuditExemption[] = [],
): (
  bones: IAutoMovieResolvedBones,
) => IAutoMovieMotionHumanAuditTangle.IPair[] {
  const within: ReturnType<
    typeof autoMovieMotionHumanAuditTangleMarginPrepareWithin
  > = autoMovieMotionHumanAuditTangleMarginPrepareWithin(body.tangle, exempt);
  const holds: readonly boolean[] = exempt.map((): boolean => true);
  const place: ReturnType<typeof prepareHumanColliderPlacement> =
    prepareHumanColliderPlacement(body);
  return (
    bones: IAutoMovieResolvedBones,
  ): IAutoMovieMotionHumanAuditTangle.IPair[] =>
    within(place(bones), holds).flatMap(
      ({
        pair,
      }: IAutoMovieMotionHumanAuditTangleMarginReading): IAutoMovieMotionHumanAuditTangle.IPair[] =>
        pair === undefined ? [] : [pair],
    );
}
