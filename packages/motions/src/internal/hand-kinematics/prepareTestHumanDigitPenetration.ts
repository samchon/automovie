import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import type { IHumanDigitColliderPlacement } from "./IHumanDigitColliderPlacement";
import type { PlaceHumanDigitColliders } from "./PlaceHumanDigitColliders";
import { prepareReadHumanDigitDepth } from "./prepareReadHumanDigitDepth";

/**
 * Whether either hand's finite posed phalanges penetrate a body collider.
 * Uses the same signed depth as `readHumanDigitDepth`, with a strict zero
 * boundary. A positive witness decides the caller's predicate immediately.
 * Parameter body: The rig that owns both digit chains and their radii.
 * Parameter place: The body's prepared collider placement.
 * Returns: The reader of whether any phalanx penetrates a nearby collider from
 * outside its own hand and forearm, from finite posed joint frames of that same
 * body and its collision shapes in the same frame, placed once when omitted.
 * Tangency has zero depth.
 */
export function prepareTestHumanDigitPenetration(
  body: IAutoMovieMotionHumanBody,
  place: PlaceHumanDigitColliders,
): (
  bones: IAutoMovieResolvedBones,
  placed?: readonly IHumanDigitColliderPlacement[],
) => boolean {
  const left = prepareReadHumanDigitDepth(body, "left");
  const right = prepareReadHumanDigitDepth(body, "right");
  return (
    bones: IAutoMovieResolvedBones,
    placed: readonly IHumanDigitColliderPlacement[] = place(bones),
  ): boolean => left(bones, placed, 0) > 0 || right(bones, placed, 0) > 0;
}
