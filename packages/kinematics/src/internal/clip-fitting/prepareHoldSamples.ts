import {
  AutoMovieGeometryCubicPieceOperations as Cubic,
  AutoMovieGeometryMath as M,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type { IAutoMovieRigidTransform, IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieKinematicsClipFitting } from "../../services/AutoMovieKinematicsClipFitting";
import { vectorAt } from "../frame-reading/vectorAt";
import type { ClipFrameReader } from "./ClipFrameReader";
import type { IClipFrame } from "./IClipFrame";
import type { IClipKeys } from "./IClipKeys";
import type { IClipLink } from "./IClipLink";
import type { IClipTouch } from "./IClipTouch";
import { joinClipPoses } from "./joinClipPoses";
import { listTouchLinks } from "./listTouchLinks";
import { orderClipLeaders } from "./orderClipLeaders";
import { prepareClipFrames } from "./prepareClipFrames";
import { seeRigTouch } from "./seeRigTouch";
import { sweepClipPose } from "./sweepClipPose";

type Pose = IAutoMovieRigidTransform;
type Emit = (pose: Pose, seconds: number) => void;

/**
 * Integrate a found hold between adjacent samples. A translated rigid site
 * follows the root Hermite cubic exactly. For other sites refine the quadrature
 * where the observed path bends, down to the declared clock precision.
 * The residuals of a general articulated path remain sampled observations.
 *
 * @reference [Simpson's rule](https://dlmf.nist.gov/3.5.ii) for integration through degree three.
 */
export function prepareHoldSamples(
  { rig, clip, tolerance }: AutoMovieKinematicsClipFitting.IProps,
  links: readonly IClipLink[],
  touches: readonly IClipTouch[],
  frames: readonly IClipFrame[],
  { poses, rates }: IClipKeys,
  scale: number,
): (contact: number, index: number, a: Pose, b: Pose, emit: Emit) => void {
  let moving: { contact: number; read: ClipFrameReader; touch: IClipTouch } | undefined;
  let leaders: ReturnType<typeof orderClipLeaders> | undefined;
  return (contact, index, a, b, emit) => {
    const touch = touches[contact]!;
    const { stands } = touch.entry;
    const start = frames[index]!.time;
    const duration = frames[index + 1]!.time - start;
    if (frames[index]!.jumps) {
      emit(a, duration);
      return;
    }
    const left = poses[index]!;
    const right = poses[index + 1]!;
    const l = rates[index]!;
    const r = rates[index + 1]!;
    if (stands && left.root.every((v, i) => i < 3 || v === right.root[i]) &&
        l.turning.every((v) => v === 0) && r.turning.every((v) => v === 0) &&
        left.values.every((v, i) => v === right.values[i] && l.values[i] === 0 && r.values[i] === 0)) {
      const back = Q.inverse(stands.rotation);
      const velocity = (v: Float64Array) => V.scale(Q.rotateVector(back, vectorAt(v, 0)), duration);
      translated(a, b, velocity(l.travel), velocity(r.travel), duration, emit);
      return;
    }
    const read = (u: number): Pose => {
      if (stands) {
        leaders ??= orderClipLeaders(rig);
        const pose = joinClipPoses(rig, leaders, left, l, right, r, duration, duration * u);
        return seeRigTouch(touch, frames[index]!, sweepClipPose(rig, pose), scale);
      }
      if (moving?.contact !== contact) {
        const plan = listTouchLinks(links, touch, false);
        moving = {
          contact, read: prepareClipFrames(clip, plan.links, []),
          touch: { ...touch, point: { ...touch.point, link: plan.point },
            support: { ...touch.support, link: plan.support } },
        };
      }
      return seeRigTouch(moving.touch, moving.read(start + u * duration, false), new Float64Array(), scale);
    };
    const bent = (p: Pose, middle: Pose, q: Pose) =>
      V.distance(V.scale(V.add(p.position, q.position), 0.5), middle.position) > tolerance.distance / 2 ||
      M.degrees(Q.angle(Q.prepareSlerp(p.rotation, q.rotation)(0.5), middle.rotation)) > tolerance.angle / 2;
    const integrate = (lo: number, hi: number, p: Pose, mid: Pose, q: Pose): void => {
      const width = (hi - lo) * duration;
      const centre = (lo + hi) / 2;
      if (width > 2 * tolerance.time && centre > lo && centre < hi) {
        const first = read((lo + centre) / 2);
        const last = read((centre + hi) / 2);
        if (bent(p, mid, q) || bent(p, first, mid) || bent(mid, last, q)) {
          integrate(lo, centre, p, first, mid);
          integrate(centre, hi, mid, last, q);
          return;
        }
        emit(first, 0);
        emit(last, 0);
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
}
