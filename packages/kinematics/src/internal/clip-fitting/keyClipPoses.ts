import {
  AutoMovieGeometryMath as M,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRotationVectorOperations,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type { IAutoMovieQuaternion, IAutoMovieResolvedRig } from "@automovie/interface";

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
  const ctrlRoot: Float64Array = new Float64Array(7);
  const rotStepQuat: Float64Array = new Float64Array(4);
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
  let rootFromBuf: Float64Array | undefined;
  let rootToBuf: Float64Array | undefined;
  let rootQ0: IAutoMovieQuaternion | undefined;
  let rootQ1: IAutoMovieQuaternion | undefined;
  let rootQ0Rate: IAutoMovieQuaternion | undefined;
  let rootQ1Rate: IAutoMovieQuaternion | undefined;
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
      const atIncoming = rates[at]!.incomingTravel;
      const rightDelta = (i: number) => 6 * u * (1 - u) * (b[i]! - a[i]!) / span +
        (1 - u) * (1 - 3 * u) * l[i]! + u * (3 * u - 2) * r[i]! - travel[at]![i]!;
      const leftDelta = (i: number) => 6 * u * (1 - u) * (b[i]! - a[i]!) / span +
        (1 - u) * (1 - 3 * u) * l[i]! + u * (3 * u - 2) * r[i]! - (atIncoming !== undefined ? atIncoming[i]! : travel[at]![i]!);
      const leftW = frames[at]!.time - frames[at - 1]!.time;
      const rightW = frames[at + 1]!.time - frames[at]!.time;
      const distance = M.hypot(offset(0), offset(1), offset(2));
      const rateErr = Math.max(
        rightW * M.hypot(rightDelta(0), rightDelta(1), rightDelta(2)),
        leftW * M.hypot(leftDelta(0), leftDelta(1), leftDelta(2)),
      ) / 3;
      const channel = (distance + rateErr) / halfDistTol;
      return { distance, angle: 0, channel };
    }
    if (!root || first !== from || last !== to) {
      // Read endpoint root buffers once per (from, to) span and share them with root rate checks.
      rootFromBuf = poses[from]!.root;
      rootToBuf = poses[to]!.root;
      const q0 = quaternionAt(rootFromBuf, 3);
      const rawQ1 = quaternionAt(rootToBuf, 3);
      const sign: number = Q.dot(q0, rawQ1) < 0 ? -1 : 1;
      const q1: IAutoMovieQuaternion = {
        x: sign * rawQ1.x,
        y: sign * rawQ1.y,
        z: sign * rawQ1.z,
        w: sign * rawQ1.w,
      };
      rootQ0 = q0;
      rootQ1 = q1;
      rootQ0Rate = Q.multiply({ ...V.scale(vectorAt(rates[from]!.turning, 0), 0.5), w: 0 }, q0);
      rootQ1Rate = Q.multiply({ ...V.scale(vectorAt(rates[to]!.turning, 0), 0.5), w: 0 }, q1);
      root = prepareClipRoot(
        { root: rootFromBuf, values: poses[from]!.values },
        rates[from]!,
        { root: rootToBuf, values: poses[to]!.values },
        rates[to]!,
      );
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
    const refRoot: Float64Array = ref.root;
    const span: number = frames[to]!.time - start;
    const leftWidth: number = frames[at]!.time - frames[at - 1]!.time;
    const rightWidth: number = frames[at + 1]!.time - frames[at]!.time;
    const width: number = Math.max(leftWidth, rightWidth);
    const u: number = span === 0 ? 0 : (frames[at]!.time - start) / span;
    const chordBasis: number = 6 * u * (1 - u);
    const fromBasis: number = (1 - u) * (1 - 3 * u);
    const toBasis: number = u * (3 * u - 2);
    // Compute exact merged-vs-reference root translational and rotational rate deltas at `at`.
    const fromTravel: Float64Array = travel ? travel[from]! : rates[from]!.travel;
    const toTravel: Float64Array = rates[to]!.incomingTravel ?? (travel ? travel[to]! : rates[to]!.travel);
    const atTravel: Float64Array = travel ? travel[at]! : rates[at]!.travel;
    const atIncomingTravel: Float64Array = rates[at]!.incomingTravel ?? atTravel;
    const mergedPosSlopeX: number = span > 0
      ? chordBasis * (rootToBuf![0]! - rootFromBuf![0]!) / span + fromBasis * fromTravel[0]! + toBasis * toTravel[0]!
      : atTravel[0]!;
    const mergedPosSlopeY: number = span > 0
      ? chordBasis * (rootToBuf![1]! - rootFromBuf![1]!) / span + fromBasis * fromTravel[1]! + toBasis * toTravel[1]!
      : atTravel[1]!;
    const mergedPosSlopeZ: number = span > 0
      ? chordBasis * (rootToBuf![2]! - rootFromBuf![2]!) / span + fromBasis * fromTravel[2]! + toBasis * toTravel[2]!
      : atTravel[2]!;
    const rootPosDx: number = span > 0 ? mergedPosSlopeX - atTravel[0]! : 0;
    const rootPosDy: number = span > 0 ? mergedPosSlopeY - atTravel[1]! : 0;
    const rootPosDz: number = span > 0 ? mergedPosSlopeZ - atTravel[2]! : 0;
    const leftRootPosDx: number = span > 0 ? mergedPosSlopeX - atIncomingTravel[0]! : 0;
    const leftRootPosDy: number = span > 0 ? mergedPosSlopeY - atIncomingTravel[1]! : 0;
    const leftRootPosDz: number = span > 0 ? mergedPosSlopeZ - atIncomingTravel[2]! : 0;
    const rightRootPosDeltaMag: number = M.hypot(rootPosDx, rootPosDy, rootPosDz);
    const leftRootPosDeltaMag: number = atIncomingTravel === atTravel
      ? rightRootPosDeltaMag
      : M.hypot(leftRootPosDx, leftRootPosDy, leftRootPosDz);
    const rootPosRateErr: number = Math.max(
      rightWidth * rightRootPosDeltaMag,
      leftWidth * leftRootPosDeltaMag,
    ) / 3;
    let rootAngDx: number = 0;
    let rootAngDy: number = 0;
    let rootAngDz: number = 0;
    let rootAngDeltaRad: number = 0;
    if (span > 0) {
      const readQ = prepareClipInterpolation(span, frames[at]!.time - start);
      const px: number = readQ(rootQ0!.x, rootQ0Rate!.x, rootQ1!.x, rootQ1Rate!.x);
      const py: number = readQ(rootQ0!.y, rootQ0Rate!.y, rootQ1!.y, rootQ1Rate!.y);
      const pz: number = readQ(rootQ0!.z, rootQ0Rate!.z, rootQ1!.z, rootQ1Rate!.z);
      const pw: number = readQ(rootQ0!.w, rootQ0Rate!.w, rootQ1!.w, rootQ1Rate!.w);
      const dpx: number = chordBasis * (rootQ1!.x - rootQ0!.x) / span + fromBasis * rootQ0Rate!.x + toBasis * rootQ1Rate!.x;
      const dpy: number = chordBasis * (rootQ1!.y - rootQ0!.y) / span + fromBasis * rootQ0Rate!.y + toBasis * rootQ1Rate!.y;
      const dpz: number = chordBasis * (rootQ1!.z - rootQ0!.z) / span + fromBasis * rootQ0Rate!.z + toBasis * rootQ1Rate!.z;
      const dpw: number = chordBasis * (rootQ1!.w - rootQ0!.w) / span + fromBasis * rootQ0Rate!.w + toBasis * rootQ1Rate!.w;
      const normSq: number = px * px + py * py + pz * pz + pw * pw;
      const invScale: number = normSq > 0 ? 2 / normSq : 0;
      // Exact world-frame angular velocity of q = p / |p|: 2 * Im(p' * conj(p)) / |p|^2.
      const omegaX: number = invScale * (dpx * pw - dpw * px - dpy * pz + dpz * py);
      const omegaY: number = invScale * (dpy * pw - dpw * py - dpz * px + dpx * pz);
      const omegaZ: number = invScale * (dpz * pw - dpw * pz - dpx * py + dpy * px);
      const refTurn: Float64Array = rates[at]!.turning;
      rootAngDx = omegaX - refTurn[0]!;
      rootAngDy = omegaY - refTurn[1]!;
      rootAngDz = omegaZ - refTurn[2]!;
      rootAngDeltaRad = M.hypot(rootAngDx, rootAngDy, rootAngDz);
    }
    let channel: number = 0;
    if (travel || channels.length > 0) {
      if (travel) {
        // On either incident subinterval the difference of the two root
        // cubics is a cubic. Its inner Bernstein control is the endpoint
        // error plus one third of the width times the rate error.
        channel = (V.distance(vectorAt(pose.root, 0), vectorAt(refRoot, 0)) +
          rootPosRateErr) / halfDistTol;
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
      // Cheap sound Lipschitz upper bound combining root translation, root rotation,
      // both root rate errors, and every articulated joint + joint rate error together.
      const rootDist: number = V.distance(
        vectorAt(pose.root, 0),
        vectorAt(refRoot, 0),
      );
      const rootAngleRad: number = Q.angle(
        quaternionAt(pose.root, 3),
        quaternionAt(refRoot, 3),
      );
      const rootContAngleRad: number = rootAngleRad + (width * rootAngDeltaRad) / 3;
      const rootContPos: number = rootDist + rootPosRateErr;
      let sampleAngleDeg: number = M.degrees(rootAngleRad);
      let sampleDist: number = rootDist + rootAngleRad * rootReach;
      let contAngleDeg: number = M.degrees(rootContAngleRad);
      let contDist: number = rootContPos + rootContAngleRad * rootReach;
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
    if (span > 0) {
      let anyRateDelta: boolean = rightRootPosDeltaMag > 0 || leftRootPosDeltaMag > 0 || rootAngDeltaRad > 0;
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
        const poseRootQ = quaternionAt(pose.root, 3);
        for (const isRight of [true, false]) {
          const signedStep: number = isRight ? rightWidth / 3 : -leftWidth / 3;
          if (signedStep === 0) continue;
          const posDx: number = isRight ? rootPosDx : leftRootPosDx;
          const posDy: number = isRight ? rootPosDy : leftRootPosDy;
          const posDz: number = isRight ? rootPosDz : leftRootPosDz;
          ctrlRoot[0] = pose.root[0]! + signedStep * posDx;
          ctrlRoot[1] = pose.root[1]! + signedStep * posDy;
          ctrlRoot[2] = pose.root[2]! + signedStep * posDz;
          if (rootAngDeltaRad > 0) {
            AutoMovieGeometryRotationVectorOperations.turnOfVector(
              signedStep * rootAngDx,
              signedStep * rootAngDy,
              signedStep * rootAngDz,
              rotStepQuat,
              0,
            );
            const turned = Q.normalize(
              Q.multiply(
                { x: rotStepQuat[0]!, y: rotStepQuat[1]!, z: rotStepQuat[2]!, w: rotStepQuat[3]! },
                poseRootQ,
              ),
            );
            ctrlRoot[3] = turned.x;
            ctrlRoot[4] = turned.y;
            ctrlRoot[5] = turned.z;
            ctrlRoot[6] = turned.w;
          } else {
            ctrlRoot[3] = pose.root[3]!;
            ctrlRoot[4] = pose.root[4]!;
            ctrlRoot[5] = pose.root[5]!;
            ctrlRoot[6] = pose.root[6]!;
          }
          for (let c: number = 0; c < coordCount; ++c)
            ctrlValues[c] = pose.values[c]! + (coordHasLink[c] === 1 ? signedStep * rateDelta[c]! : 0);
          followClipLeaders(rig, led, ctrlValues);
          const ctrl = compareClipPoses(place(sweep({ root: ctrlRoot, values: ctrlValues })), refBody);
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
