import type { AutoMovieKinematicsClipFitting } from "../../services/AutoMovieKinematicsClipFitting";
import type { IClipFrame } from "./IClipFrame";
import type { IClipKeys } from "./IClipKeys";
import type { IClipPose } from "./IClipPose";
import type { IClipPoseRate } from "./IClipPoseRate";
import { compareClipPoses } from "./compareClipPoses";
import { findRigCoordinates } from "./findRigCoordinates";
import { joinClipPoses } from "./joinClipPoses";
import { measurePoseRate } from "./measurePoseRate";
import { reduceClipKeys } from "./reduceClipKeys";

/**
 * Keep the fewest samples whose cubics hold every joint, site and attitude within the
 * tolerance at all other samples.
 *
 * All coordinates share their keys, and the error is measured at the body. So the joints
 * of a chain need no parts of a tolerance.
 *
 * @param bodies The swept links at each sample.
 * @param sweep Place the links for a pose.
 * @param firm Samples that are keys in any case.
 */
export function keyClipPoses(
  { rig, clip, map, tolerance }: AutoMovieKinematicsClipFitting.IProps,
  frames: readonly IClipFrame[],
  poses: readonly IClipPose[],
  bodies: readonly Float64Array[],
  sweep: (pose: IClipPose) => Float64Array,
  firm: readonly number[],
): IClipKeys {
  const rates: readonly IClipPoseRate[] = frames.map((_, index) =>
    measurePoseRate(frames, poses, index, clip.loop === "repeat"),
  );
  const channels = map.channels.map(({ to, error }) => ({
    coordinate: findRigCoordinates(rig, { of: to })!.coordinates[0]!,
    error,
  }));
  const measure = (
    from: number,
    to: number,
    at: number,
  ): { readonly distance: number; readonly angle: number; readonly channel: number } => {
    const start: number = frames[from]!.time;
    const pose: IClipPose = joinClipPoses(
      rig,
      poses[from]!,
      rates[from]!,
      poses[to]!,
      rates[to]!,
      frames[to]!.time - start,
      frames[at]!.time - start,
    );
    return {
      ...compareClipPoses(rig, sweep(pose), bodies[at]!),
      channel: Math.max(
        0,
        ...channels.map(({ coordinate, error }) => Math.abs(pose.values[coordinate]! - poses[at]!.values[coordinate]!) / error),
      ),
    };
  };
  // The last reading of a key goes to the next key that is kept, so it is the error between both.
  const errors: Map<number, { readonly to: number; distance: number; angle: number }> = new Map();
  const kept: readonly number[] = reduceClipKeys(firm, (from, to, at) => {
    const { distance, angle, channel } = measure(from, to, at);
    const known = errors.get(from);
    if (known?.to === to) {
      known.distance = Math.max(known.distance, distance);
      known.angle = Math.max(known.angle, angle);
    } else errors.set(from, { to, distance, angle });
    return Math.max(
      distance / tolerance.distance,
      angle / tolerance.angle,
      channel,
    );
  });
  let distance: number = 0;
  let angle: number = 0;
  kept.slice(1).forEach((to, index) => {
    const known = errors.get(kept[index]!);
    // Two keys without a sample between them were not read.
    if (known?.to !== to) return;
    distance = Math.max(distance, known.distance);
    angle = Math.max(angle, known.angle);
  });
  return { kept, poses, rates, distance, angle };
}
