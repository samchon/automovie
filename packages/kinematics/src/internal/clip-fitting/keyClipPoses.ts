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
import type { IClipNumber } from "./IClipNumber";
import type { IClipPose } from "./IClipPose";
import type { IClipPoseRate } from "./IClipPoseRate";
import { compareClipPoses } from "./compareClipPoses";
import { findRigCoordinates } from "./findRigCoordinates";
import { followClipLeaders } from "./followClipLeaders";
import { joinClipPoses } from "./joinClipPoses";
import { measurePoseRate } from "./measurePoseRate";
import { orderClipLeaders } from "./orderClipLeaders";
import { prepareClipBody } from "./prepareClipBody";
import { prepareClipInterpolation } from "./prepareClipInterpolation";
import { prepareClipNeighbours } from "./prepareClipNeighbours";
import { prepareClipRoot } from "./prepareClipRoot";
import { reduceClipKeys } from "./reduceClipKeys";

const RAD_PER_DEG: number = Math.PI / 180;

/**
 * Keep the fewest samples whose cubics hold every joint, site and attitude within the
 * tolerance at all other samples.
 *
 * All coordinates share their keys, and the error is measured at the body. So the joints
 * of a chain need no parts of a tolerance.
 *
 * @param bodyAt The swept links at each sample.
 * @param sweep Place the links for a pose.
 * @param firm Samples that are keys in any case.
 */
export function keyClipPoses(
  { rig, clip, map, tolerance }: AutoMovieKinematicsClipFitting.IProps,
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
  led: readonly ILedCoordinate[] = orderClipLeaders(rig),
  place = prepareClipBody(rig),
  resolved?: readonly number[],
  translationOnly = false,
): IClipKeys {
  // A stated edge may differ from a native key only by the rounding
  // of a sum (for instance a phase added to a period). Preserve both
  // instants, but never extrapolate the difference of two such poses
  // into the entire next interval. Share only their velocity stencil.
  const aliases = new Map<number, number>();
  if (keyTimes && contactSides?.size) {
    for (const i of contactSides.keys()) {
      const frame = frames[i]!;
      if (keyTimes.has(frame.time) || frame.jumps || frames[i - 1]?.jumps) continue;
      for (const j of [i - 1, i + 1]) {
        const key = frames[j];
        if (!key || !keyTimes.has(key.time) || key.jumps || frames[j - 1]?.jumps) continue;
        if (Math.abs(frame.time - key.time) < tolerance.time / 2 &&
            clip.duration + frame.time === clip.duration + key.time) aliases.set(i, j);
      }
    }
  }
  const order = aliases.size ? frames.flatMap((_, i) => aliases.has(i) ? [] : [i]) : undefined;
  const samples = order ? order.map((i) => frames[i]!) : frames;
  const targets = order ? order.map((i) => poses[i]!) : poses;
  const indexOf = order && new Map(order.map((i, k) => [i, k]));
  const neighbours = keyTimes && contactSides?.size ? prepareClipNeighbours(samples, keyTimes) : undefined;
  const resolve = !resolved && map.channels.length ? findRigCoordinates(rig) : undefined;
  const channels = map.channels.map(({ to, error }, i) => ({
    coordinate: resolved ? resolved[i]! : resolve!({ of: to })!.coordinates[0]!,
    error,
  }));
  let analytic: Set<number> | undefined;
  numbers?.forEach(({ track }, i) => {
    if (track.interpolation !== "step" && track.times.length > 1 &&
      (track.channel.kind !== "node" || track.channel.path !== "rotation")) (analytic ??= new Set()).add(channels[i]!.coordinate);
  });
  const fixed = translationOnly ? { turning: new Float64Array(3), values: new Float64Array(rig.coordinates.length) } : undefined;
  const rates: readonly IClipPoseRate[] = frames.map((_, index) => {
    const rate = fixed && travel ? { ...fixed, travel: travel[index]! } : measurePoseRate(
      samples,
      targets,
      indexOf ? indexOf.get(aliases.get(index) ?? index)! : index,
      clip.loop === "repeat",
      contactSides?.get(index),
      neighbours,
      travel?.[index],
      analytic,
    );
    if (!travel) return rate;
    const arrival = frames[index]!.jumps || frames[index - 1]?.jumps
      ? undefined : incoming?.get(frames[index]!.time);
    return arrival ? { ...rate, incomingTravel: arrival } : rate;
  });
  // Mapped affine and Hermite tracks supply their rates. Even a piece too
  // short to split can have equal values and a substantial excursion.
  numbers?.forEach(({ track, width, component }, channel) => {
    if (!analytic?.has(channels[channel]!.coordinate)) return;
    const { coordinate } = channels[channel]!;
    const { factor, offset } = map.channels[channel]!;
    const { least, most } = rig.coordinates[coordinate]!;
    const { times, values } = track;
    const linear = track.interpolation === "linear";
    let key = 1;
    for (const [i, frame] of frames.entries()) {
      const { time, jumps } = frame;
      while (key < times.length - 1 && (times[key]! < time || (times[key] === time && !jumps))) ++key;
      const a = linear ? width * (key - 1) + component : 3 * width * (key - 1) + width + component;
      const b = a + (linear ? width : 3 * width);
      const h = times[key]! - times[key - 1]!;
      const u = (time - times[key - 1]!) / h;
      const v = linear ? (values[b]! - values[a]!) / h : values[a + width]!;
      const w = linear ? v : values[b - width]!;
      const held = (jumps && time === times[0]) ||
        (time === times.at(-1) && time < clip.duration && !jumps);
      const slope = held || u < 0 || u > 1 ? 0 : linear || u === 0 ? v : u === 1 ? w :
        6 * u * (1 - u) * (values[b]! - values[a]!) / h +
        (1 - u) * (1 - 3 * u) * v + u * (3 * u - 2) * w;
      const value = frame.numbers[channel]! * factor + offset;
      rates[i]!.values[coordinate] = value < least || value > most ? 0 : slope * factor;
    }
  });
  // Adjacent firm keys leave no candidate to place or certify.
  if (firm.length === frames.length) return { kept: firm, poses, rates, distance: 0, angle: 0 };
  // Precompute downstream lever-arm upper bounds per link so smooth spans skip full FK sweeps.
  // Returns `null` when non-link site offsets or unbounded prismatic slides cannot be bounded statically.
  const reachFromLink: Float64Array | null = translationOnly ? null : computeDownstreamReach(rig);
  const rootReach: number = reachFromLink !== null
    ? reachFromLink[0]!
    : Infinity;
  const coordCount: number = translationOnly ? 0 : rig.coordinates.length;
  const coordLever: Float64Array = new Float64Array(coordCount);
  const coordIsTurn: Uint8Array = new Uint8Array(coordCount);
  const coordHasLink: Uint8Array = new Uint8Array(coordCount);
  let linkedCoordCount: number = 0;
  for (let c: number = 0; c < coordCount; ++c) {
    const info = rig.coordinates[c]!;
    if (info.link < 0) continue;
    coordHasLink[c] = 1;
    ++linkedCoordCount;
    if (reachFromLink !== null) {
      if (info.unit === "deg") {
        coordIsTurn[c] = 1;
        coordLever[c] = reachFromLink[info.link]! * RAD_PER_DEG;
      } else {
        coordIsTurn[c] = 0;
        coordLever[c] = 1;
      }
    }
  }
  const rateDelta: Float64Array = new Float64Array(coordCount);
  const ctrlValues: Float64Array = new Float64Array(coordCount);
  /** The samples that were compared with joined poses, each with its sites. */
  const placed: Map<number, IClipBody> = new Map();
  const sampled = (at: number): IClipBody => {
    const known: IClipBody = placed.get(at) ?? place(bodyAt(at));
    placed.set(at, known);
    return known;
  };
  const halfDistTol: number = 0.5 * tolerance.distance;
  const certDistTol: number = tolerance.distance * (1 - 64 * Number.EPSILON);
  const certAngleTol: number = tolerance.angle * (1 - 64 * Number.EPSILON);

  let root: ReturnType<typeof prepareClipRoot> | undefined;
  let first = -1;
  let last = -1;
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
      const delta = (i: number) => 6 * u * (1 - u) * (b[i]! - a[i]!) / span +
        (1 - u) * (1 - 3 * u) * l[i]! + u * (3 * u - 2) * r[i]! - travel[at]![i]!;
      const width = Math.max(frames[at + 1]!.time - frames[at]!.time, frames[at]!.time - frames[at - 1]!.time);
      const distance = M.hypot(offset(0), offset(1), offset(2));
      const channel = (distance + width * M.hypot(delta(0), delta(1), delta(2)) / 3) / halfDistTol;
      return { distance, angle: 0, channel };
    }
    if (!root || first !== from || last !== to) {
      root = prepareClipRoot(poses[from]!, rates[from]!, poses[to]!, rates[to]!);
      first = from;
      last = to;
    }
    const pose: IClipPose = joinClipPoses(
      rig,
      led,
      poses[from]!,
      rates[from]!,
      poses[to]!,
      rates[to]!,
      frames[to]!.time - start,
      frames[at]!.time - start,
      undefined,
      root,
    );
    const ref: IClipPose = poses[at]!;
    const span: number = frames[to]!.time - start;
    const leftWidth: number = frames[at]!.time - frames[at - 1]!.time;
    const rightWidth: number = frames[at + 1]!.time - frames[at]!.time;
    const width: number = Math.max(leftWidth, rightWidth);
    const u: number = span === 0 ? 0 : (frames[at]!.time - start) / span;
    const chordBasis: number = 6 * u * (1 - u);
    const fromBasis: number = (1 - u) * (1 - 3 * u);
    const toBasis: number = u * (3 * u - 2);
    let channel: number = 0;
    if (travel || channels.length > 0) {
      if (travel) {
        // On either incident subinterval the difference of the two root
        // cubics is a cubic. Its inner Bernstein control is the endpoint
        // error plus one third of the width times the rate error.
        const arrival = rates[to]!.incomingTravel ?? rates[to]!.travel;
        const delta = (axis: number) =>
          chordBasis * (poses[to]!.root[axis]! - poses[from]!.root[axis]!) / span +
          fromBasis * travel[from]![axis]! + toBasis * arrival[axis]! - travel[at]![axis]!;
        channel = (V.distance(vectorAt(pose.root, 0), vectorAt(ref.root, 0)) +
          width * M.hypot(delta(0), delta(1), delta(2)) / 3) / halfDistTol;
        if (channel > 1) return { distance: 0, angle: 0, channel };
      }
      for (let i: number = 0; i < channels.length; ++i) {
        const { coordinate, error } = channels[i]!;
        const slope = chordBasis * (poses[to]!.values[coordinate]! - poses[from]!.values[coordinate]!) / span +
          fromBasis * rates[from]!.values[coordinate]! + toBasis * rates[to]!.values[coordinate]!;
        const err = (Math.abs(pose.values[coordinate]! - ref.values[coordinate]!) +
          width * Math.abs(slope - rates[at]!.values[coordinate]!) / 3) / error;
        if (err > 1) return { distance: 0, angle: 0, channel: err };
        if (err > channel) channel = err;
      }
    }
    if (reachFromLink !== null) {
      // Cheap sound Lipschitz upper bound for both discrete samples and continuous
      // between-sample Bernstein control points before running full FK sweeps.
      const rootDist: number = V.distance(
        vectorAt(pose.root, 0),
        vectorAt(ref.root, 0),
      );
      const rootAngleRad: number = Q.angle(
        quaternionAt(pose.root, 3),
        quaternionAt(ref.root, 3),
      );
      let sampleAngleDeg: number = M.degrees(rootAngleRad);
      let sampleDist: number = rootDist + rootAngleRad * rootReach;
      let contAngleDeg: number = sampleAngleDeg;
      let contDist: number = sampleDist;
      if (contDist <= certDistTol && contAngleDeg <= certAngleTol) {
        for (let c: number = 0; c < coordCount; ++c) {
          if (coordHasLink[c] === 0) continue;
          const diff: number = Math.abs(pose.values[c]! - ref.values[c]!);
          let contDiff: number = diff;
          if (span > 0) {
            const slope: number =
              chordBasis * (poses[to]!.values[c]! - poses[from]!.values[c]!) / span +
              fromBasis * rates[from]!.values[c]! +
              toBasis * rates[to]!.values[c]!;
            contDiff += (width * Math.abs(slope - rates[at]!.values[c]!)) / 3;
          }
          if (contDiff === 0) continue;
          sampleDist += diff * coordLever[c]!;
          contDist += contDiff * coordLever[c]!;
          if (coordIsTurn[c] === 1) {
            sampleAngleDeg += diff;
            contAngleDeg += contDiff;
          }
          if (contDist > certDistTol || contAngleDeg > certAngleTol) break;
        }
        if (contDist <= certDistTol && contAngleDeg <= certAngleTol)
          return { distance: sampleDist, angle: sampleAngleDeg, channel };
      }
    }
    const sample = compareClipPoses(place(sweep(pose)), sampled(at));
    if (sample.distance > tolerance.distance || sample.angle > tolerance.angle)
      return { ...sample, channel };
    if (linkedCoordCount > 0 && span > 0) {
      let anyRateDelta: boolean = false;
      for (let c: number = 0; c < coordCount; ++c) {
        if (coordHasLink[c] === 0) continue;
        const slope: number =
          chordBasis * (poses[to]!.values[c]! - poses[from]!.values[c]!) / span +
          fromBasis * rates[from]!.values[c]! +
          toBasis * rates[to]!.values[c]!;
        const delta: number = slope - rates[at]!.values[c]!;
        rateDelta[c] = delta;
        if (delta !== 0) anyRateDelta = true;
      }
      if (anyRateDelta) {
        const refBody = sampled(at);
        for (const signedStep of [rightWidth / 3, -leftWidth / 3]) {
          if (signedStep === 0) continue;
          for (let c: number = 0; c < coordCount; ++c)
            ctrlValues[c] = pose.values[c]! + (coordHasLink[c] === 1 ? signedStep * rateDelta[c]! : 0);
          followClipLeaders(rig, led, ctrlValues);
          const ctrl = compareClipPoses(place(sweep({ root: pose.root, values: ctrlValues })), refBody);
          if (ctrl.distance > tolerance.distance || ctrl.angle > tolerance.angle)
            return {
              distance: Math.max(sample.distance, ctrl.distance),
              angle: Math.max(sample.angle, ctrl.angle),
              channel,
            };
        }
      }
    }
    return { ...sample, channel };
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
    if (!(miss <= 1)) return miss;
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
