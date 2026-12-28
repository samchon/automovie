import {
  AutoMovieGeometryMath as M,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type { IAutoMovieResolvedRig } from "@automovie/interface";

import type { AutoMovieKinematicsClipFitting } from "../../services/AutoMovieKinematicsClipFitting";
import { quaternionAt } from "../frame-reading/quaternionAt";
import { vectorAt } from "../frame-reading/vectorAt";
import type { ILedCoordinate } from "../rig-asking/ILedCoordinate";
import type { IClipBody } from "./IClipBody";
import type { IClipFrame } from "./IClipFrame";
import type { IClipKeys } from "./IClipKeys";
import type { IClipPose } from "./IClipPose";
import type { IClipPoseRate } from "./IClipPoseRate";
import { compareClipPoses } from "./compareClipPoses";
import { findRigCoordinates } from "./findRigCoordinates";
import { joinClipPoses } from "./joinClipPoses";
import { measurePoseRate } from "./measurePoseRate";
import { orderClipLeaders } from "./orderClipLeaders";
import { prepareClipBody } from "./prepareClipBody";
import { reduceClipKeys } from "./reduceClipKeys";

const RAD_PER_DEG: number = Math.PI / 180;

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
  contactSides?: ReadonlyMap<number, ReadonlyMap<number, -1 | 0 | 1>>,
  keyTimes?: ReadonlySet<number>,
  travel?: readonly Float64Array[],
  fits?: (from: number, to: number, piece: number) => boolean,
): IClipKeys {
  const rates: readonly IClipPoseRate[] = frames.map((_, index) => {
    const rate = measurePoseRate(
      frames,
      poses,
      index,
      clip.loop === "repeat",
      contactSides?.get(index),
      keyTimes,
    );
    if (!travel) return rate;
    return { ...rate, travel: travel[index]! };
  });
  const channels = map.channels.map(({ to, error }) => ({
    coordinate: findRigCoordinates(rig, { of: to })!.coordinates[0]!,
    error,
  }));
  // Precompute downstream lever-arm upper bounds per link so smooth spans skip full FK sweeps.
  // Returns `null` when non-link site offsets or unbounded prismatic slides cannot be bounded statically.
  const reachFromLink: Float64Array | null = computeDownstreamReach(rig);
  const rootReach: number = reachFromLink !== null
    ? reachFromLink[0]!
    : Infinity;
  const coordCount: number = rig.coordinates.length;
  const coordLever: Float64Array = new Float64Array(coordCount);
  const coordIsTurn: Uint8Array = new Uint8Array(coordCount);
  if (reachFromLink !== null) {
    for (let c: number = 0; c < coordCount; ++c) {
      const info = rig.coordinates[c]!;
      if (info.unit === "deg") {
        coordIsTurn[c] = 1;
        coordLever[c] = reachFromLink[info.link]! * RAD_PER_DEG;
      } else {
        coordIsTurn[c] = 0;
        coordLever[c] = 1;
      }
    }
  }
  const led: readonly ILedCoordinate[] = orderClipLeaders(rig);
  const place: ReturnType<typeof prepareClipBody> = prepareClipBody(rig);
  /** The samples that were compared with joined poses, each with its sites. */
  const placed: Map<number, IClipBody> = new Map();
  const sampled = (at: number): IClipBody => {
    const known: IClipBody = placed.get(at) ?? place(bodies[at]!);
    placed.set(at, known);
    return known;
  };
  const halfDistTol: number = 0.5 * tolerance.distance;
  const halfAngleTol: number = 0.5 * tolerance.angle;

  const measure = (
    from: number,
    to: number,
    at: number,
  ): { readonly distance: number; readonly angle: number; readonly channel: number } => {
    const start: number = frames[from]!.time;
    const pose: IClipPose = joinClipPoses(
      rig,
      led,
      poses[from]!,
      rates[from]!,
      poses[to]!,
      rates[to]!,
      frames[to]!.time - start,
      frames[at]!.time - start,
    );
    const ref: IClipPose = poses[at]!;
    let channel: number = 0;
    if (travel) {
      // On either incident subinterval the difference of the two root
      // cubics is a cubic. Its inner Bernstein control is the endpoint
      // error plus one third of the width times the rate error.
      const span = frames[to]!.time - start;
      const u = (frames[at]!.time - start) / span;
      const width = Math.max(frames[at + 1]!.time - frames[at]!.time, frames[at]!.time - frames[at - 1]!.time);
      const delta = (axis: number) =>
        6 * u * (1 - u) * (poses[to]!.root[axis]! - poses[from]!.root[axis]!) / span +
        (1 - u) * (1 - 3 * u) * travel[from]![axis]! + u * (3 * u - 2) * travel[to]![axis]! - travel[at]![axis]!;
      channel = (V.distance(vectorAt(pose.root, 0), vectorAt(ref.root, 0)) +
        width * M.hypot(delta(0), delta(1), delta(2)) / 3) / halfDistTol;
    }
    for (let i: number = 0; i < channels.length; ++i) {
      const { coordinate, error } = channels[i]!;
      const err: number = Math.abs(pose.values[coordinate]! - ref.values[coordinate]!) /
        error;
      if (err > channel) channel = err;
    }
    if (reachFromLink !== null) {
      // Cheap sound Lipschitz upper bound before full FK sweep.
      const rootDist: number = V.distance(
        vectorAt(pose.root, 0),
        vectorAt(ref.root, 0),
      );
      const rootAngleRad: number = Q.angle(
        quaternionAt(pose.root, 3),
        quaternionAt(ref.root, 3),
      );
      let boundAngleDeg: number = M.degrees(rootAngleRad);
      let boundDist: number = rootDist + rootAngleRad * rootReach;
      if (boundDist <= halfDistTol && boundAngleDeg <= halfAngleTol) {
        for (let c: number = 0; c < coordCount; ++c) {
          const diff: number = Math.abs(pose.values[c]! - ref.values[c]!);
          if (diff === 0) continue;
          boundDist += diff * coordLever[c]!;
          if (coordIsTurn[c] === 1) boundAngleDeg += diff;
          if (boundDist > halfDistTol || boundAngleDeg > halfAngleTol) break;
        }
        if (boundDist <= halfDistTol && boundAngleDeg <= halfAngleTol)
          return { distance: boundDist, angle: boundAngleDeg, channel };
      }
    }
    return {
      ...compareClipPoses(place(sweep(pose)), sampled(at)),
      channel,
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
      fits && (!fits(from, to, at - 1) || (at === to - 1 && !fits(from, to, at))) ? 2 : 0,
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

/**
 * Upper bound on distance from each link origin to any descendant link or site, metres.
 * Returns `null` if any site uses a non-link placement or any prismatic joint has unbounded travel.
 */
function computeDownstreamReach(
  rig: IAutoMovieResolvedRig,
): Float64Array | null {
  const count: number = rig.links.length;
  const reach: Float64Array = new Float64Array(count);
  for (let s: number = 0; s < rig.sites.length; ++s) {
    const link: number = rig.sites[s]!.link;
    if (link < 0) continue;
    const on = rig.rig.sites![s]!.on;
    if (on.type !== "link") return null;
    const siteOff: number = V.length(on.frame.position);
    if (siteOff > reach[link]!) reach[link] = siteOff;
  }
  for (let l: number = count - 1; l >= 0; --l) {
    const { parent, joint, first, count: dofCount } = rig.links[l]!;
    let slideMax: number = 0;
    for (let d: number = 0; d < dofCount; ++d) {
      const coord = rig.coordinates[first + d]!;
      if (coord.unit !== "deg") {
        const travel: number = Math.max(
          Math.abs(coord.least),
          Math.abs(coord.most),
        );
        if (travel === Infinity) return null;
        slideMax += travel;
      }
    }
    // Include intra-joint slide travel in `reach[l]` so turn axes on the same link account for it.
    reach[l] = reach[l]! + slideMax;
    if (parent < 0) continue;
    const jointOff: number = V.length(rig.rig.joints![joint]!.frame.position);
    const candidate: number = jointOff + reach[l]!;
    if (candidate > reach[parent]!) reach[parent] = candidate;
  }
  return reach;
}
