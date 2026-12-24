import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryPhysics as Physics,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryJointRomOperations as Rom,
} from "@automovie/geometry";
import { AutoMovieHumanDefaultHumanoidRom as Range } from "@automovie/human";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone as Bone,
  IAutoMovieJointPose,
  IAutoMoviePose,
} from "@automovie/interface";

import type { IRig } from "../performance/retainedRigs";

/**
 * Compute within-ROM open-palm thumb angles so the thumb sits at or behind
 * the palm's outward contact plane (`y <= 0` in the palm site frame).
 *
 * Searches only admitted ROM bounds for the side's thumb metacarpal and
 * phalanges against the rig's measured palm site and resolved thumb chain.
 */
export function openPalmThumb(
  rig: IRig,
  side: AutoMovieHumanSide,
): readonly IAutoMovieJointPose[] | undefined {
  const resolve = rig.resolve;
  const skeleton = rig.skeleton;
  if (!resolve || !skeleton) return undefined;
  const palm = rig.sites.get(side === "left" ? "palmLeft" : "palmRight");
  if (!palm) return undefined;
  const meta: Bone = `${side}ThumbMetacarpal`;
  const prox: Bone = `${side}ThumbProximal`;
  const dist: Bone = `${side}ThumbDistal`;
  const handBone: Bone = `${side}Hand`;
  const romOf = (bone: Bone) => {
    const rec = skeleton.bones.find((b) => b.bone === bone);
    const constraint = rec?.constraint ??
      (rig.human ? Range[bone] : undefined) ??
      null;
    return {
      constraint,
      scan: constraint ? Rom.prepareScanJointRom(bone, constraint) : null,
    };
  };
  const metaRom = romOf(meta);
  const proxRom = romOf(prox);
  const distRom = romOf(dist);
  const valid = (
    scan: ReturnType<typeof Rom.prepareScanJointRom> | null,
    j: IAutoMovieJointPose,
  ): boolean => {
    if (!scan) return true;
    let ok = true;
    scan(j, (_axis, _actual, excess) => {
      if (excess > Rom.ROM_TOLERANCE) ok = false;
    });
    return ok;
  };
  const thumbSegments = (rig.geometry ?? rig.segments ?? rig.profile)?.segments
    .filter((seg) => seg.bone === meta || seg.bone === prox || seg.bone === dist)
    .flatMap((seg) => seg.shapes.map((shape) => ({
      bone: seg.bone as Bone,
      bounds: Physics.preparePhysicalShapeBounds(shape),
    }))) ?? [];
  const measureProtrusion = (joints: IAutoMovieJointPose[]): number => {
    const pose: IAutoMoviePose = { skeleton: skeleton.id, root: null, joints };
    const bones = resolve(pose);
    const hand = bones[Index[handBone]];
    const dThumb = bones[Index[dist]];
    const pThumb = bones[Index[prox]];
    if (!hand || !dThumb || !pThumb) return Infinity;
    const palmInSkeleton = Rigid.prepareCompose(Rigid.bone(hand))(palm.frame);
    const toPalm = Rigid.prepareRelative(palmInSkeleton);
    if (thumbSegments.length) {
      let max = -Infinity;
      for (const { bone, bounds } of thumbSegments) {
        const resolved = bones[Index[bone]];
        if (!resolved) continue;
        const y = bounds(toPalm(Rigid.bone(resolved))).max.y;
        if (y > max) max = y;
      }
      return max;
    }
    const py = toPalm(Rigid.bone(pThumb)).position.y;
    const dy = toPalm(Rigid.bone(dThumb)).position.y;
    return Math.max(py, dy);
  };

  const mfMin = metaRom.constraint?.flexion?.min ?? -25;
  const mfMax = metaRom.constraint?.flexion?.max ?? 50;
  const maMin = metaRom.constraint?.abduction?.min ?? -15;
  const maMax = metaRom.constraint?.abduction?.max ?? 60;
  const mtMin = metaRom.constraint?.twist?.min ?? -15;
  const mtMax = metaRom.constraint?.twist?.max ?? 15;
  const pfMin = proxRom.constraint?.flexion?.min ?? -10;
  const dfMin = distRom.constraint?.flexion?.min ?? -15;

  let best: IAutoMovieJointPose[] = [
    { bone: meta, flexion: 0, abduction: 0, twist: 0 },
    { bone: prox, flexion: 0, abduction: 0, twist: 0 },
    { bone: dist, flexion: 0, abduction: 0, twist: 0 },
  ];
  let bestProtrusion = measureProtrusion(best);
  if (bestProtrusion <= 0) return best;

  const sample = (lo: number, hi: number, steps: number): number[] => {
    const out: number[] = [];
    for (let i = 0; i <= steps; ++i) out.push(lo + (hi - lo) * (i / steps));
    return out;
  };
  const proxCand = valid(proxRom.scan, {
    bone: prox,
    flexion: pfMin,
    abduction: 0,
    twist: 0,
  })
    ? pfMin
    : 0;
  const distCand = valid(distRom.scan, {
    bone: dist,
    flexion: dfMin,
    abduction: 0,
    twist: 0,
  })
    ? dfMin
    : 0;

  for (const mf of sample(mfMin, mfMax, 6)) {
    for (const ma of sample(maMin, maMax, 6)) {
      for (const mt of [mtMin, 0, mtMax]) {
        const mj: IAutoMovieJointPose = {
          bone: meta,
          flexion: mf,
          abduction: ma,
          twist: mt,
        };
        if (!valid(metaRom.scan, mj)) continue;
        const cand: IAutoMovieJointPose[] = [
          mj,
          { bone: prox, flexion: proxCand, abduction: 0, twist: 0 },
          { bone: dist, flexion: distCand, abduction: 0, twist: 0 },
        ];
        const y = measureProtrusion(cand);
        if (y < bestProtrusion) {
          bestProtrusion = y;
          best = cand;
        }
      }
    }
  }
  return best;
}
