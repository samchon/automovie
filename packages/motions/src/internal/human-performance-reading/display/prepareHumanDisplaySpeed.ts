import type {
  IAutoMovieMotionHumanPreparedRoot,
  IAutoMovieMotionHumanSegment,
  IAutoMovieMotionInterval,
  IAutoMovieVector3,
} from "@automovie/interface";

import { hasDirectHumanDisplay as hasDirectDisplay } from "./hasDirectHumanDisplay";
import { affineRate } from "./prepare-human-display-speed/affineRate";

/**
 * Read the exact world velocity of a material point on a rigid displayed pose.
 * A fixed root rotation and fixed direct joints make the angular lever term
 * zero for every point, including an off-axis region. This is the fixed-angle
 * case of Bullet d3afe761, btContinuousConvexCollision.cpp.
 *
 * The proof covers the half-open film window. A caller reads the displayed
 * closing second separately because a track may end there.
 * A caller that verifies an exact successor can allow an authored redirect
 * or zero-duration blend with no displayed offset.
 */
export function prepareHumanDisplaySpeed(
  person: IAutoMovieMotionHumanSegment.IPerson,
  segment: IAutoMovieMotionHumanSegment,
  window: IAutoMovieMotionInterval,
  allowSettledTransition: boolean = false,
): IAutoMovieVector3 | undefined {
  const { motion } = segment.composed;
  if (
    !hasDirectDisplay(person, segment, window, allowSettledTransition) ||
    motion.contacts.length !== 0
  )
    return undefined;

  let root: IAutoMovieMotionHumanPreparedRoot | undefined;
  for (const track of motion.tracks) {
    if (track.type === "prop") continue;
    if (
      track.start > window.start ||
      track.end < window.end ||
      track.weight !== undefined ||
      track.mask !== undefined
    )
      return undefined;
    if (track.type === "joint" && track.angles.times.length === 1) continue;
    if (
      track.type !== "root" ||
      root !== undefined ||
      track.blend === "add" ||
      track.source !== undefined ||
      track.position.width !== 3 ||
      track.rotation.width !== 4 ||
      track.rotation.times.length !== 1
    )
      return undefined;
    root = track;
  }
  return root === undefined ? undefined : affineRate(root.position, window);
}
