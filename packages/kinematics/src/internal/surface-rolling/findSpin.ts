import { AutoMovieGeometryQuaternion, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieResolvedFrameFixed, IAutoMovieResolvedRig, IAutoMovieRigAxis, IAutoMovieVector3 } from "@automovie/interface";

import { findSite } from "../motion-measuring/findSite";

/** Sine of the angle between two axes, and metres between them, below which they are one. */
const SAME: number = 1e-9;

/**
 * Find the coordinate that turns a site about the axis about which it rolls, or -1 where no
 * single one does.
 *
 * It is the last axis of the joint of the site's link, because no other one stays in place in
 * that link.
 */
export function findSpin(rig: IAutoMovieResolvedRig, { site, link }: IAutoMovieResolvedFrameFixed): number {
  const { on, rolls } = findSite(rig, site);
  const { joint, first, count } = rig.links[link]!;
  if (rolls === undefined || on.type !== "link" || joint < 0 || count === 0) return -1;
  const { motion } = rig.rig.joints![joint]!;
  if (motion.type !== "axes") return -1;
  const axis: IAutoMovieRigAxis = motion.axes[motion.axes.length - 1]!;
  if (axis.motion !== "turn") return -1;
  const { cross, length } = AutoMovieGeometryVector3;
  const own: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(on.frame.rotation, rolls);
  return length(cross(axis.direction, own)) > SAME || length(cross(axis.direction, on.frame.position)) > SAME ? -1 : first + count - 1;
}
