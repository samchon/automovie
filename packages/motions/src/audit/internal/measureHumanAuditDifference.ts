import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineBoneNames,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanAuditDifference,
  IAutoMovieMotionHumanAuditMeasure,
  IAutoMovieMotionHumanAuditMotion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuditMotion } from "./AutoMovieMotionHumanAuditMotion";
import { mirrorHumanBone } from "./mirrorHumanBone";

/*
 * How far two displayed motions are apart: the largest distance between the
 * same joint centre of both at the same film second.
 *
 * Three properties of a motion are stated as a difference of two runs:
 *
 * - Determinism: the same seed and the same chain give a difference of zero;
 * - Seed sensitivity: another seed gives a difference above zero when the action
 *   varies, and still a clean audit;
 * - Left and right symmetry: the motion of the mirrored order (every side
 *   swapped) is the mirror image of the first, so with `mirror` the second
 *   motion is reflected in the sagittal plane `x = plane` and its left bones
 *   are compared with the first one's right bones.
 *
 * The two motions are read over the shorter one's length, and the difference of
 * their lengths is reported beside the distance, since two motions that agree
 * while both last still differ when one is longer.
 * Parameter a: The first motion.
 * Parameter b: The second motion.
 * Parameter subject: The person in the first motion.
 * Parameter options: The second person, the reflection and the grid.
 * Returns: The largest distance and the difference of lengths.
 * Throws when the second motion lacks a bone of the first.
 */
export function measureHumanAuditDifference(
  a: IAutoMovieMotionHumanAuditMotion,
  b: IAutoMovieMotionHumanAuditMotion,
  subject: string,
  options: IAutoMovieMotionHumanAuditDifference.IOptions = {},
): IAutoMovieMotionHumanAuditDifference.IResult {
  const other: string = options.other ?? subject;
  let distance: IAutoMovieMotionHumanAuditMeasure = {
    value: 0,
    time: 0,
    where: "none",
  };
  // The place in the second motion's bones each bone is compared with.
  const places: readonly number[] = AutoMovieEngineBoneNames.map(
    (bone: AutoMovieHumanoidBone): number =>
      AutoMovieEngineBoneIndex[
        options.mirror === undefined ? bone : mirrorHumanBone(bone)
      ],
  );
  const firstAt: (t: number) => IAutoMovieResolvedBones = a.bones(subject);
  const secondAt: (t: number) => IAutoMovieResolvedBones = b.bones(other);
  for (const t of AutoMovieMotionHumanAuditMotion.grid(
    0,
    Math.min(a.end, b.end),
    options.rate ?? 24,
  )) {
    const first: IAutoMovieResolvedBones = firstAt(t);
    const second: IAutoMovieResolvedBones = secondAt(t);
    for (let i: number = 0; i < first.length; ++i) {
      const resolved: IAutoMovieResolvedBone | undefined = first[i];
      if (resolved === undefined) continue;
      const bone: AutoMovieHumanoidBone = resolved.bone;
      const twin: IAutoMovieResolvedBone | undefined = second[places[i]!];
      if (twin === undefined)
        throw new Error(`The second motion has no counterpart of ${bone}`);
      const p: IAutoMovieVector3 = resolved.worldPosition;
      const q: IAutoMovieVector3 = twin.worldPosition;
      const x: number =
        options.mirror === undefined ? q.x : 2 * options.mirror - q.x;
      const value: number = Math.hypot(p.x - x, p.y - q.y, p.z - q.z);
      if (value > distance.value) distance = { value, time: t, where: bone };
    }
  }
  return { distance, duration: Math.abs(a.end - b.end) };
}
