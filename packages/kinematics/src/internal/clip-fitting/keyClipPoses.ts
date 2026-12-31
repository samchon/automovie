import {
  AutoMovieGeometryMath,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";

import type { AutoMovieKinematicsClipFitting } from "../../services/AutoMovieKinematicsClipFitting";
import { vectorAt } from "../frame-reading/vectorAt";
import type { ILedCoordinate } from "../rig-asking/ILedCoordinate";
import type { IClipFrame } from "./IClipFrame";
import type { IClipKeys } from "./IClipKeys";
import type { IClipNumber } from "./IClipNumber";
import type { IClipPose } from "./IClipPose";
import type { IClipPoseRate } from "./IClipPoseRate";
import type { IClipRow } from "./IClipRow";
import type { IClipSpent } from "./IClipSpent";
import { listChannelCoordinates } from "./listChannelCoordinates";
import { orderClipLeaders } from "./orderClipLeaders";
import { poseClipRow } from "./poseClipRow";
import { prepareClipBody } from "./prepareClipBody";
import { prepareClipInterpolation } from "./prepareClipInterpolation";
import { prepareClipProof } from "./prepareClipProof";
import { prepareClipRows } from "./prepareClipRows";
import { rateClipPoses } from "./rateClipPoses";
import { reduceClipKeys } from "./reduceClipKeys";

/** Where the coordinates begin in an `IClipRow`. */
const VALUES: number = 7;

/**
 * Keep the fewest samples whose cubics hold every joint, site and attitude within the
 * tolerance of the cubics through all samples, at every second.
 *
 * All coordinates share their keys, and the error is measured at the body. So the joints
 * of a chain need no parts of a tolerance. A sample whose removal is not proved to hold is kept.
 *
 * @param bodyAt The swept links at each sample.
 * @param sweep Place the links for a pose.
 * @param firm Samples that are keys in any case.
 * @param spentAt What the cubics through all samples may already miss of the recording on both sides of a sample. It is
 *   taken from the tolerance, so both together stay within it. Absent, nothing.
 */
export function keyClipPoses(
  props: AutoMovieKinematicsClipFitting.IProps,
  frames: readonly IClipFrame[],
  poses: readonly IClipPose[],
  bodyAt: (index: number) => Float64Array,
  sweep: (pose: IClipPose) => Float64Array,
  firm: readonly number[],
  contactSides?: ReadonlyMap<number, ReadonlyMap<number, -1 | 0 | 1>>,
  keyTimes?: ReadonlySet<number>,
  travel?: readonly Float64Array[],
  fits?: (from: number, to: number, piece: number) => boolean,
  numbers?: readonly IClipNumber[],
  incoming?: ReadonlyMap<number, Float64Array>,
  led: readonly ILedCoordinate[] = orderClipLeaders(props.rig),
  place = prepareClipBody(props.rig),
  coordinates: readonly number[] = listChannelCoordinates(props),
  translationOnly = false,
  rates: readonly IClipPoseRate[] = rateClipPoses({
    props, frames, poses, channels: coordinates, contactSides, keyTimes, travel, numbers, incoming, isMovedOnly: translationOnly,
  }),
  spentAt?: (index: number) => IClipSpent,
): IClipKeys {
  const { rig, map, tolerance } = props;
  // The samples may already have taken the other half.
  const share: number = spentAt === undefined ? 1 : 1 / 2;
  const channels = coordinates.map((coordinate, i) => ({ coordinate, error: share * map.channels[i]!.error }));
  // Adjacent firm keys leave no candidate to place or certify.
  if (firm.length === frames.length) return { kept: firm, poses, rates, distance: 0, angle: 0 };
  // A channel tolerance does not bound the displacement of a joint driven
  // through an arbitrary coupling. Follow the ordered laws back to their inputs.
  const drivers = new Set<number>();
  if (channels.length) for (let i = led.length - 1; i >= 0; --i) {
    const { follower, leaders } = led[i]!;
    if (rig.coordinates[follower]!.link >= 0 || drivers.has(follower))
      for (const source of leaders) drivers.add(source);
  }
  const halfDistTol: number = 0.5 * tolerance.distance;
  const rows = prepareClipRows(frames, poses, rates);
  const prove = translationOnly && travel
    ? undefined
    : prepareClipProof({ rig, led, tolerance, frames, poses, rates, rows, place, bodyAt, sweep, spentAt });
  const measure = (
    from: number,
    to: number,
    at: number,
  ): { readonly distance: number; readonly angle: number; readonly channel: number } => {
    const start: number = frames[from]!.time;
    // With fixed joints and attitude all links and sites acquire exactly
    // the same displacement. Bound this one cubic in world coordinates.
    if (translationOnly && travel) {
      const span = frames[to]!.time - start;
      const elapsed = frames[at]!.time - start;
      const u = elapsed / span;
      const read = prepareClipInterpolation(span, elapsed);
      const a = poses[from]!.root;
      const b = poses[to]!.root;
      const l = travel[from]!;
      const incomingTravel = rates[to]!.incomingTravel;
      const r = incomingTravel !== undefined ? incomingTravel : travel[to]!;
      const offset = (i: number) => read(a[i]!, l[i]!, b[i]!, r[i]!) - poses[at]!.root[i]!;
      const atIncoming = rates[at]!.incomingTravel;
      const rightDelta = (i: number) => 6 * u * (1 - u) * (b[i]! - a[i]!) / span +
        (1 - u) * (1 - 3 * u) * l[i]! + u * (3 * u - 2) * r[i]! - travel[at]![i]!;
      const leftDelta = (i: number) => 6 * u * (1 - u) * (b[i]! - a[i]!) / span +
        (1 - u) * (1 - 3 * u) * l[i]! + u * (3 * u - 2) * r[i]! - (atIncoming !== undefined ? atIncoming[i]! : travel[at]![i]!);
      const leftW = frames[at]!.time - frames[at - 1]!.time;
      const rightW = frames[at + 1]!.time - frames[at]!.time;
      const distance = AutoMovieGeometryMath.hypot(offset(0), offset(1), offset(2));
      const rateErr = Math.max(
        rightW * AutoMovieGeometryMath.hypot(rightDelta(0), rightDelta(1), rightDelta(2)),
        leftW * AutoMovieGeometryMath.hypot(leftDelta(0), leftDelta(1), leftDelta(2)),
      ) / 3;
      const channel = (distance + rateErr) / halfDistTol;
      return { distance, angle: 0, channel };
    }
    const joined: IClipRow = rows.join(from, to, at);
    const pose: IClipPose = poseClipRow(rig, led, joined);
    const ref: IClipPose = poses[at]!;
    const leftWidth: number = frames[at]!.time - frames[at - 1]!.time;
    const rightWidth: number = frames[at + 1]!.time - frames[at]!.time;
    let channel: number = 0;
    if (travel) {
      // On either incident subinterval the difference of the two root
      // cubics is a cubic. Its inner Bernstein control is the endpoint
      // error plus one third of the width times the rate error.
      const known: IClipRow = rows.sample(at);
      const rateErr: number = Math.max(
        rightWidth * AutoMovieGeometryVector3.distance(vectorAt(joined.leaving, 0), vectorAt(known.leaving, 0)),
        leftWidth * AutoMovieGeometryVector3.distance(vectorAt(joined.arriving, 0), vectorAt(known.arriving, 0)),
      ) / 3;
      channel = (AutoMovieGeometryVector3.distance(vectorAt(joined.numbers, 0), vectorAt(known.numbers, 0)) + rateErr) / halfDistTol;
      if (channel > 1) return { distance: 0, angle: 0, channel };
    }
    const width: number = Math.max(leftWidth, rightWidth);
    for (const { coordinate, error } of channels) {
      const slope: number = joined.leaving[VALUES + coordinate]!;
      // Preserve both Hermite data at this knot unless the merged channel
      // agrees exactly. Its follower can amplify even a small rate change.
      if (drivers.has(coordinate) && (pose.values[coordinate] !== ref.values[coordinate] ||
          slope !== rates[at]!.values[coordinate]))
        return { distance: 0, angle: 0, channel: Infinity };
      const err = (Math.abs(pose.values[coordinate]! - ref.values[coordinate]!) +
        width * Math.abs(slope - rates[at]!.values[coordinate]!) / 3) / error;
      if (err > 1) return { distance: 0, angle: 0, channel: err };
      if (err > channel) channel = err;
    }
    const { distance, angle, isProved } = prove!({ from, to, at, joined, pose });
    return { distance, angle, channel: isProved ? channel : Infinity };
  };
  // The last reading of a key goes to the next key that is kept, so it is the error between both.
  const errors: Map<number, { readonly to: number; distance: number; angle: number }> = new Map();
  // Only a complete certificate replaces a previously accepted interval.
  // A failed attempt to remove its end must leave the report unchanged.
  let left = -1;
  let right = -1;
  let visits = 0;
  let farthest = 0;
  let widest = 0;
  const kept: readonly number[] = reduceClipKeys(firm, (from, to, at) => {
    const { distance, angle, channel } = measure(from, to, at);
    const miss = Math.max(distance / tolerance.distance, angle / tolerance.angle, channel);
    // An overflowed distance can leave no comparable miss, and that is no fit.
    const isNear: boolean = miss <= 1;
    if (!isNear) return miss;
    if (fits && (!fits(from, to, at - 1) || (at === to - 1 && !fits(from, to, at)))) return 2;
    if (left !== from || right !== to) {
      left = from;
      right = to;
      visits = 0;
      farthest = 0;
      widest = 0;
    }
    farthest = Math.max(farthest, distance);
    widest = Math.max(widest, angle);
    if (++visits === to - from - 1) errors.set(from, { to, distance: farthest, angle: widest });
    return miss;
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
