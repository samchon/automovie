import {
  AutoMovieGeometryMath,
  AutoMovieGeometryUnitStepOperations,
  AutoMovieGeometrySolidVector,
} from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanRigFrame } from "../IHumanRigFrame";
import type { IHumanLimbForm } from "./IHumanLimbForm";
import type { IHumanLimbSkin } from "./IHumanLimbSkin";

/**
 * Maximum concave curvature product `R_in * (dθ / ds)` allowed for a lofted tube's
 * cross-sections. Strictly below 1 so adjacent planar slices never intersect on the
 * inner side of a bend, even on high-BMI or short-bone joints.
 *
 * @reference Bloomenthal, J. (1990), "Calculation of Reference Frames Along a Space Curve",
 *   Graphics Gems I, Academic Press: non-self-intersecting canal/swept tube condition `κ · R < 1`.
 */
const CURVATURE_LIMIT: number = 0.82;
const SAMPLES: readonly number[] = [0.1, 0.25, 0.4, 0.5, 0.6, 0.75, 0.9];

/**
 * Guard a limb's cross-section frames against slice overlap on the concave side of
 * bent joints. Returns the raw frame function unchanged when every joint already
 * satisfies `R_in · κ ≤ CURVATURE_LIMIT`.
 */
export function guardHumanLimbFrame(
  joints: readonly AutoMovieVector3Tuple[],
  front: AutoMovieVector3Tuple,
  raw: (place: number) => IHumanRigFrame,
  skin: IHumanLimbSkin,
  reach: Pick<IHumanLimbForm.IReach, "from" | "to">,
): (place: number) => IHumanRigFrame {
  if (joints.length < 3) return raw;
  const boneVecs: AutoMovieVector3Tuple[] = joints.slice(1).map((joint, i) =>
    AutoMovieGeometrySolidVector.sub(joint, joints[i]!),
  );
  const bones: AutoMovieVector3Tuple[] = boneVecs.map((v) => AutoMovieGeometrySolidVector.unit(v)!);
  const firstFront: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.unit(
    AutoMovieGeometrySolidVector.combine([
      [1, front],
      [-AutoMovieGeometrySolidVector.dot(front, bones[0]!), bones[0]!],
    ]),
  )!;
  const bends: IBendGuard[] = [];
  let needsGuard: boolean = false;

  for (let i: number = 1; i < bones.length; ++i) {
    const cross: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.cross(bones[i - 1]!, bones[i]!);
    const angle: number = AutoMovieGeometryMath.atan2(
      AutoMovieGeometryMath.hypot(cross[0], cross[1], cross[2]),
      AutoMovieGeometrySolidVector.dot(bones[i - 1]!, bones[i]!),
    );
    const axis: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.unit(cross) ?? firstFront;
    const maxK = (from: number, to: number): number => {
      const span: number = to - from;
      if (span <= 0 || angle < 1e-5) return 0;
      let peak: number = 0;
      for (const u of SAMPLES) {
        const place: number = from + u * span;
        if (place < reach.from || place > reach.to) continue;
        const speed: number = centerlineSpeed(boneVecs, place);
        if (speed <= 1e-6) continue;
        const rIn: number = concaveReach(raw(place), skin, place, axis);
        const rate: number = angle * 6 * u * (1 - u) / span;
        const k: number = rIn * rate / speed;
        if (k > peak) peak = k;
      }
      return peak;
    };
    const defaultFrom: number = i - 0.5;
    const defaultTo: number = i + 0.5;
    const defaultK: number = maxK(defaultFrom, defaultTo);
    if (defaultK <= CURVATURE_LIMIT) {
      bends.push({ joint: i, axis, angle, from: defaultFrom, to: defaultTo });
      continue;
    }
    needsGuard = true;
    // Spread the section rotation continuously from the default 0.5-bone half-span up to 1 bone before damping,
    // so a limb near CURVATURE_LIMIT never jumps discontinuously between two spans during across-tape fitting.
    let half: number = Math.min(1, 0.5 * defaultK / CURVATURE_LIMIT);
    let wideFrom: number = Math.max(reach.from, i - half);
    let wideTo: number = Math.min(reach.to, i + half);
    let spreadK: number = maxK(wideFrom, wideTo);
    if (spreadK > CURVATURE_LIMIT && half < 1) {
      half = Math.min(1, half * spreadK / CURVATURE_LIMIT);
      wideFrom = Math.max(reach.from, i - half);
      wideTo = Math.min(reach.to, i + half);
      spreadK = maxK(wideFrom, wideTo);
    }
    const damp: number = spreadK > CURVATURE_LIMIT
      ? CURVATURE_LIMIT / spreadK
      : 1;
    bends.push({
      joint: i,
      axis,
      angle: angle * damp,
      from: wideFrom,
      to: wideTo,
    });
  }

  if (!needsGuard) return raw;

  return (place) => {
    const origin: AutoMovieVector3Tuple = raw(place).origin;
    let along: AutoMovieVector3Tuple = bones[0]!;
    let ahead: AutoMovieVector3Tuple = firstFront;
    for (const bend of bends) {
      if (place <= bend.from) continue;
      const u: number = place >= bend.to
        ? 1
        : (place - bend.from) / (bend.to - bend.from);
      const turn: number = bend.angle *
        AutoMovieGeometryUnitStepOperations.smoothstep(u);
      along = AutoMovieGeometrySolidVector.rotate(along, bend.axis, turn);
      ahead = AutoMovieGeometrySolidVector.rotate(ahead, bend.axis, turn);
    }
    return { origin, along, front: ahead, side: AutoMovieGeometrySolidVector.cross(along, ahead) };
  };
}

interface IBendGuard {
  readonly joint: number;
  readonly axis: AutoMovieVector3Tuple;
  readonly angle: number;
  readonly from: number;
  readonly to: number;
}

/** Speed `|d(origin)/d(place)|` along the quadratic B-spline centerline, in millimetres per bone. */
function centerlineSpeed(
  boneVecs: readonly AutoMovieVector3Tuple[],
  place: number,
): number {
  const joint: number = Math.round(place);
  if (joint >= 1 && joint < boneVecs.length) {
    const t: number = place - joint + 0.5;
    const deriv: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.combine([
      [1 - t, boneVecs[joint - 1]!],
      [t, boneVecs[joint]!],
    ]);
    return AutoMovieGeometrySolidVector.norm(deriv);
  }
  const bone: number = Math.min(
    boneVecs.length - 1,
    Math.max(0, Math.floor(place)),
  );
  return AutoMovieGeometrySolidVector.norm(boneVecs[bone]!);
}

/** Cross-section reach toward the center of curvature (`axis × along`), in millimetres. */
function concaveReach(
  { along, side, front }: IHumanRigFrame,
  skin: IHumanLimbSkin,
  place: number,
  axis: AutoMovieVector3Tuple,
): number {
  const inward: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.cross(axis, along);
  const inSide: number = AutoMovieGeometrySolidVector.dot(inward, side);
  const inFront: number = AutoMovieGeometrySolidVector.dot(inward, front);
  const length: number = AutoMovieGeometryMath.hypot(inSide, inFront);
  if (length <= 1e-9) return 0;
  const [mx, my] = skin.middle(place);
  const direction: number = AutoMovieGeometryMath.atan2(inFront, inSide) * 180 /
    Math.PI;
  return Math.max(
    0,
    (mx * inSide + my * inFront) / length + skin.radius(place, direction),
  );
}
