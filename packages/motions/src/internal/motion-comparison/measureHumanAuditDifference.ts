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

import { readHumanAuditSampleTimes } from "../motion-audit-timing/readHumanAuditSampleTimes";
import { mirrorHumanBone } from "../bone-symmetry/mirrorHumanBone";

/** Compare displayed joint centres over the common duration.
 *
 * Mirror the second motion and compare opposite bones when requested.
 * Keep the duration difference separate from the spatial result.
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
  for (const t of readHumanAuditSampleTimes(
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
