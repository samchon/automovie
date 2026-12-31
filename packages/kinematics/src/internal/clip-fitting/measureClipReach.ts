import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieResolvedRig } from "@automovie/interface";

import type { ILedCoordinate } from "../rig-asking/ILedCoordinate";
import type { IClipFrame } from "./IClipFrame";
import type { IClipPose } from "./IClipPose";
import type { IClipPoseRate } from "./IClipPoseRate";
import { fixRigSite } from "./fixRigSite";
import { followClipLeaders } from "./followClipLeaders";
import { prepareLedBounds } from "./prepareLedBounds";

/**
 * Greatest distance from the origin of each link to any link or site that it carries, metres, at every second of a recording.
 *
 * A joint that slides lies as far out as the cubics between the samples lead it, which can be beyond its range.
 */
export function measureClipReach(
  rig: IAutoMovieResolvedRig,
  led: readonly ILedCoordinate[],
  frames: readonly IClipFrame[],
  poses: readonly IClipPose[],
  rates: readonly IClipPoseRate[],
): Float64Array {
  const slides: Float64Array | null = rig.coordinates.some(({ link, unit }) => link >= 0 && unit !== "deg")
    ? greatestValues(rig, led, frames, poses, rates)
    : null;
  const reach: Float64Array = new Float64Array(rig.links.length);
  for (const [site, { link }] of rig.sites.entries())
    if (link >= 0) reach[link] = Math.max(reach[link]!, AutoMovieGeometryVector3.length(fixRigSite(rig, site).transform.position));
  for (let link: number = rig.links.length - 1; link >= 0; --link) {
    const { parent, joint, first, count } = rig.links[link]!;
    // What slides within a joint moves the arm of its own turns too.
    for (let c: number = first; c < first + count; ++c)
      if (rig.coordinates[c]!.unit !== "deg") reach[link]! += slides![c]!;
    if (parent >= 0)
      reach[parent] = Math.max(reach[parent]!, AutoMovieGeometryVector3.length(rig.rig.joints![joint]!.frame.position) + reach[link]!);
  }
  return reach;
}

/** Greatest size of each coordinate over the recording. */
function greatestValues(
  rig: IAutoMovieResolvedRig,
  led: readonly ILedCoordinate[],
  frames: readonly IClipFrame[],
  poses: readonly IClipPose[],
  rates: readonly IClipPoseRate[],
): Float64Array {
  const base: Float64Array = Float64Array.from(poses[0]!.values);
  followClipLeaders(rig, led, base);
  const [greatest, away] = [new Float64Array(base.length), new Float64Array(base.length)];
  for (const [index, { values }] of poses.entries()) {
    const time: number = frames[index]!.time;
    // The controls of the cubics before and behind a sample enclose them.
    const [before, behind] = [
      (time - (frames[index - 1]?.time ?? time)) / 3,
      ((frames[index + 1]?.time ?? time) - time) / 3,
    ];
    const longest: number = Math.max(before, behind);
    for (let c: number = 0; c < base.length; ++c) {
      const bow: number = longest * Math.abs(rates[index]!.values[c]!);
      greatest[c] = Math.max(greatest[c]!, Math.abs(values[c]!) + bow);
      away[c] = Math.max(away[c]!, Math.abs(values[c]! - base[c]!) + bow);
    }
  }
  if (led.length === 0) return greatest;
  const { radii } = prepareLedBounds(rig, led, base, away);
  for (const { follower } of led) greatest[follower] = Math.max(greatest[follower]!, Math.abs(base[follower]!) + radii[follower]!);
  return greatest;
}
