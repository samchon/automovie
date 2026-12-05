import type { IAutoMovieMotionHumanBody, IAutoMovieResolvedBones, IAutoMovieMotionHumanAuditTangle } from "@automovie/interface";
import { prepareHumanColliderPlacement } from "../../collider-placement/prepareHumanColliderPlacement";

import { prepareEntering } from "../auto-movie-motion-human-audit-tangle-margin/prepareEntering";

/**
 * Every segment of one body that passes into a segment of another body in one
 * pose. Two bodies share no joint and no rest pose, so every pair is read at
 * its full depth.
 * Parameter body: The body whose probes are read.
 * Parameter other: The body they are read against.
 * Returns: The reader of the pairs on the two bodies' displayed bones, `a` of
 * `body` in `b` of `other`, with `seconds` zero.
 */
export function prepareAcross(
  body: IAutoMovieMotionHumanBody,
  other: IAutoMovieMotionHumanBody,
): (
  bones: IAutoMovieResolvedBones,
  otherBones: IAutoMovieResolvedBones,
) => IAutoMovieMotionHumanAuditTangle.IPair[] {
  const entering: ReturnType<
    typeof prepareEntering
  > = prepareEntering(
    body.tangle,
    other.tangle,
  );
  const place: ReturnType<typeof prepareHumanColliderPlacement> =
    prepareHumanColliderPlacement(body);
  const placeOther: ReturnType<typeof prepareHumanColliderPlacement> =
    prepareHumanColliderPlacement(other);
  return (
    bones: IAutoMovieResolvedBones,
    otherBones: IAutoMovieResolvedBones,
  ): IAutoMovieMotionHumanAuditTangle.IPair[] =>
    entering(place(bones), placeOther(otherBones));
}
