import {
  AutoMovieGeometryCubicPieceOperations as Cubic,
  AutoMovieGeometryMath as M,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type { IAutoMovieRigidTransform, IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieKinematicsClipFitting } from "../../services/AutoMovieKinematicsClipFitting";
import { vectorAt } from "../frame-reading/vectorAt";
import type { IClipFrame } from "./IClipFrame";
import type { IClipKeys } from "./IClipKeys";
import type { IClipLink } from "./IClipLink";
import type { IClipTouch } from "./IClipTouch";
import { constantClipTrack } from "./constantClipTrack";
import { joinClipPoses } from "./joinClipPoses";
import { orderClipLeaders } from "./orderClipLeaders";
import { prepareMovingHold } from "./prepareMovingHold";
import type { readCarrierTravel } from "./readCarrierTravel";
import { seeRigTouch } from "./seeRigTouch";
import { sweepClipPose } from "./sweepClipPose";

type Pose = IAutoMovieRigidTransform;
type Emit = (pose: Pose, seconds: number) => void;

/**
 * Integrate a hold between adjacent samples. A translated rigid site
 * follows the root Hermite cubic exactly. A moving support also supplies
 * derivative bounds. Report a sampled estimate when neither is available.
 *
 * @reference [Simpson's rule](https://dlmf.nist.gov/3.5.ii) for integration through degree three.
 */
export function prepareHoldSamples(
  { rig, clip, tolerance, map }: AutoMovieKinematicsClipFitting.IProps,
  links: readonly IClipLink[],
  touches: readonly IClipTouch[],
  frames: readonly IClipFrame[],
  { poses, rates }: IClipKeys,
  scale: number,
  uncertain?: (contact: number) => void,
  carrier?: ReturnType<typeof readCarrierTravel>,
  incoming?: (contact: number, index: number) => Pose,
): (contact: number, index: number, a: Pose, b: Pose, emit: Emit) => void {
  const moving = prepareMovingHold(clip, links, scale);
  // Endpoint agreement cannot exclude a whole turn between the keys.
  // Only take the rigid shortcut when the source supplies no such motion.
  const rigid = carrier && !map.slides.length && !links.some(({ used, rotation, scale: size }) =>
    used && [rotation, size].some((track) =>
      track && track.interpolation !== "step" && !constantClipTrack(track)));
  let leaders: ReturnType<typeof orderClipLeaders> | undefined;
  return (contact, index, a, b, emit) => {
    const touch = touches[contact]!;
    const { stands } = touch.entry;
    const start = frames[index]!.time;
    const duration = frames[index + 1]!.time - start;
    const jump = frames[index]!.jumps;
    const end = frames[index + 1]!.time;
    const left = poses[index]!;
    const right = poses[index + 1]!;
    const l = rates[index]!;
    const r = rates[index + 1]!;
    if (stands && jump && incoming) b = incoming(contact, index);
    if (stands && rigid && (!jump || incoming) && left.root.every((v, i) => i < 3 || v === right.root[i]) &&
        l.turning.every((v) => v === 0) && r.turning.every((v) => v === 0) &&
        left.values.every((v, i) => rig.coordinates[i]!.axis === null ||
          (v === right.values[i] && l.values[i] === 0 && r.values[i] === 0))) {
      const back = Q.inverse(stands.rotation);
      const velocity = (v: Float64Array) => V.scale(Q.rotateVector(back, vectorAt(v, 0)), duration);
      translated(a, b, velocity(carrier.read(start, 1)), velocity(carrier.read(end, -1)),
        duration, emit, tolerance.distance, () => uncertain?.(contact));
      return;
    }
    const support = stands ? undefined : moving(touch, start);
    const second = (u: number) => u === 1 ? end : start + u * duration;
    if (support && jump) b = support.at(end, true);
    if (!support) uncertain?.(contact);
    if (!support && jump) {
      // No continuous pose interpolation is valid through an articulated cut.
      emit(a, duration);
      return;
    }
    const read = (u: number): Pose => {
      if (stands) {
        leaders ??= orderClipLeaders(rig);
        const pose = joinClipPoses(rig, leaders, left, l, right, r, duration, duration * u);
        return seeRigTouch(touch, frames[index]!, sweepClipPose(rig, pose), scale);
      }
      return support!.at(second(u), false);
    };
    const bent = (p: Pose, middle: Pose, q: Pose) =>
      V.distance(V.scale(V.add(p.position, q.position), 0.5), middle.position) > tolerance.distance / 2 ||
      M.degrees(Q.angle(Q.prepareSlerp(p.rotation, q.rotation)(0.5), middle.rotation)) > tolerance.angle / 2;
    // At fraction u the chord error is u(1-u) times the width times
    // the difference between the average velocities on the two sides.
    // One quarter of the tolerance leaves room for both Simpson's mean
    // and the omitted radial maximum, since distance is convex on a chord.
    const bounded = (lo: number, hi: number, width: number): boolean => {
      if (!support) return false;
      const { piece, factor } = support;
      if (!piece || piece.end < end) return false;
      const bounds = piece.read(second(lo), second(hi));
      if (!bounds) return false;
      const spread = (axis: number) => bounds[axis]![1] - bounds[axis]![0];
      return width * factor * M.hypot(spread(1), spread(2), spread(3)) <= tolerance.distance;
    };
    // Limit the work of a single ill-conditioned interval. Exhaustion is
    // reported, never interpreted as evidence that a path is flat.
    let remaining = 1024;
    const integrate = (lo: number, hi: number, p: Pose, mid: Pose, q: Pose): void => {
      const width = (hi - lo) * duration;
      const centre = (lo + hi) / 2;
      const proved = bounded(lo, hi, width);
      if ((support && !proved) || bent(p, mid, q) || !support) {
        if (remaining > 0 && second(centre) > second(lo) && second(centre) < second(hi)) {
          const first = read((lo + centre) / 2);
          const last = read((centre + hi) / 2);
          if ((support && !proved) || bent(p, mid, q) || bent(p, first, mid) || bent(mid, last, q)) {
            --remaining;
            integrate(lo, centre, p, first, mid);
            integrate(centre, hi, mid, last, q);
            return;
          }
          emit(first, 0);
          emit(last, 0);
        } else uncertain?.(contact);
      }
      emit(p, width / 6);
      emit(mid, width * (2 / 3));
      emit(q, width / 6);
    };
    integrate(0, 1, a, read(0.5), b);
  };
}

/** Integrate the normalized cubic and include all its coordinate extrema in the residual. */
function translated(
  a: Pose, b: Pose, left: IAutoMovieVector3, right: IAutoMovieVector3, duration: number, emit: Emit,
  distance: number, uncertain: () => void,
): void {
  const rows = new Float64Array(12);
  const extrema = new Set<number>();
  for (const [i, axis] of (["x", "y", "z"] as const).entries()) {
    Cubic.writeCubicPiece(rows, 4 * i, 1, a.position[axis], left[axis], b.position[axis], right[axis]);
    const { leastAt, greatestAt } = Cubic.cubicRange(rows, 4 * i, 0, 1);
    for (const t of [leastAt, greatestAt]) if (t > 0 && t < 1) extrema.add(t);
  }
  const site = (t: number): Pose => ({
    position: V.create(Cubic.cubicValue(rows, 0, t), Cubic.cubicValue(rows, 4, t), Cubic.cubicValue(rows, 8, t)),
    rotation: a.rotation,
  });
  emit(a, duration / 6);
  emit(site(0.5), duration * (2 / 3));
  emit(b, duration / 6);
  for (const t of extrema) if (t !== 0.5) emit(site(t), 0);
  // Between extrema of x and z their radial distance can still turn.
  // A cubic's second derivative is affine, so its norm is greatest at
  // one of the ends. Linear interpolation misses by at most M h² / 8.
  const acceleration = (axis: "x" | "z") => {
    const delta = b.position[axis] - a.position[axis];
    return Math.max(
      Math.abs(6 * delta - 4 * left[axis] - 2 * right[axis]),
      Math.abs(4 * right[axis] + 2 * left[axis] - 6 * delta),
    );
  };
  const count = Math.ceil(Math.sqrt(M.hypot(acceleration("x"), acceleration("z")) / (8 * distance)));
  if (count > 1024) uncertain();
  const n = Math.min(1024, count);
  for (let i = 1; i < n; ++i) if (2 * i !== n) emit(site(i / n), 0);
}
