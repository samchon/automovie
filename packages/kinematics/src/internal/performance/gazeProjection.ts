import {
  AutoMovieGeometryHumanoidJointAxes,
  AutoMovieGeometryKinematicsOperations as K,
} from "@automovie/geometry";
import { AutoMovieHumanoidRestFrame } from "@automovie/human";
import type { AutoMovieHumanoidBone as Bone } from "@automovie/interface";

import type { IPerformanceSnapshot } from "./IPerformanceSnapshot";
import type { IRig } from "./retainedRigs";

/** A material point only follows its parent chain. Prepare that projection once per targeted site. */
export function gazeProjection(
  gazes: NonNullable<IPerformanceSnapshot["gazes"]>,
  rigs: ReadonlyMap<string, IRig>,
): ReadonlyMap<string, ReadonlyMap<string, IRig["resolve"]>> {
  const projections = new Map<string, Map<string, IRig["resolve"]>>();
  for (const { subject, dwells } of gazes) for (const { target } of dwells) {
    if (target.kind !== "person" && target.kind !== "self") continue;
    const id = target.kind === "person" ? target.subject : subject;
    const rig = rigs.get(id);
    const site = rig?.sites.get(target.region);
    if (!rig?.skeleton || !site) continue;
    let sites = projections.get(id);
    if (!sites) {
      sites = new Map();
      projections.set(id, sites);
    }
    if (sites.has(target.region)) continue;
    const chain = new Set<Bone>();
    for (let bone: Bone | null = site.bone; bone && !chain.has(bone); bone = rig.parents.get(bone) ?? null)
      chain.add(bone);
    const resolve = K.prepareResolvePose({
      id: rig.skeleton.id, bones: rig.skeleton.bones.filter(({ bone }) => chain.has(bone)),
    }, AutoMovieGeometryHumanoidJointAxes, AutoMovieHumanoidRestFrame);
    sites.set(target.region, (pose) => K.indexResolvedBones(resolve({
      ...pose, joints: pose.joints.filter(({ bone }) => chain.has(bone)),
    })));
  }
  return projections;
}
