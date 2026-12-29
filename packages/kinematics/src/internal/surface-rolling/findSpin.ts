import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieResolvedRig,
  IAutoMovieRigAxis,
  IAutoMovieTolerance,
  IAutoMovieVector3,
} from "@automovie/interface";

import { findSite } from "../motion-measuring/findSite";
import type { PinnedFrame } from "../surface-touch/PinnedFrame";

/**
 * Find the coordinate that turns a site about the axis about which it rolls, or -1 where no
 * single one does.
 *
 * It is the last axis of the joint of the site's link, because no other one stays in place in
 * that link. Two axes are one when neither their directions nor their places differ by more than
 * the tolerance.
 */
export function findSpin(
  rig: IAutoMovieResolvedRig,
  { site, link, pin }: PinnedFrame,
  { distance, angle }: IAutoMovieTolerance,
): number {
  const { on, rolls } = findSite(rig, site);
  const { joint, first, count } = rig.links[link]!;
  const axle = on.type === "link" ? on.frame : pin;
  if (rolls === undefined || !axle || joint < 0 || count === 0)
    return -1;
  const { motion } = rig.rig.joints![joint]!;
  if (motion.type !== "axes") return -1;
  const axis: IAutoMovieRigAxis = motion.axes[motion.axes.length - 1]!;
  if (axis.motion !== "turn") return -1;
  const { cross, length } = AutoMovieGeometryVector3;
  const own: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(
    axle.rotation,
    rolls,
  );
  const isAslant: boolean = length(cross(axis.direction, own)) >
    AutoMovieGeometryMath.radians(angle);
  return isAslant || length(cross(axis.direction, axle.position)) > distance
    ? -1
    : first + count - 1;
}
