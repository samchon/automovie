import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryTransform as Transform,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieEntity,
  IAutoMovieJointCoupling as Coupling,
  IAutoMovieMotionMoved as Moved,
  IAutoMovieMotionPose as Pose,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieTransform,
} from "@automovie/interface";

function follower(coupling: Coupling, value: number): number {
  switch (coupling.type) {
    case "ratio": return value * coupling.ratio + (coupling.offset ?? 0);
    case "crankSlider": {
      const { crank, rod, dead = 0, offset = 0 } = coupling;
      function travel(angle: number): number {
        const t = angle * Q.DEG2RAD;
        const y = crank * Math.sin(t) - offset;
        return crank * Math.cos(t) + Math.sqrt((rod - y) * (rod + y));
      }
      return travel(value) - travel(dead);
    }
    case "table": {
      const { points } = coupling;
      for (let i = 1; i < points.length; i++) {
        const a = points[i - 1]!;
        const b = points[i]!;
        if (value < a.leader || value > b.leader) continue;
        if (value === b.leader) return b.follower;
        const u = (value - a.leader) / (b.leader - a.leader);
        return (1 - u) * a.follower + u * b.follower;
      }
      return NaN;
    }
  }
}

export function prepareEntityRig(entity: IAutoMovieEntity, driven: ReadonlySet<string>) {
  const bones = new Map(entity.rig.bones.map((row) => [row.bone, row]));
  if (bones.size !== entity.rig.bones.length) return null;
  const ordered: IAutoMovieEntity["rig"]["bones"][number][] = [];
  const visiting = new Set<string>();
  const visited = new Set<string>();
  const links = new Map<string, (pose: Pose) => IAutoMovieTransform>();
  function visit(id: string): boolean {
    if (visited.has(id)) return true;
    const bone = bones.get(id);
    if (!bone || visiting.has(id)) return false;
    visiting.add(id);
    if (bone.parent !== null && !visit(bone.parent)) return false;
    const { joint, rest } = bone;
    if (driven.has(id) && (joint.type === "spherical" || joint.type === "fixed" || joint.coupling)) return false;
    if ("coupling" in joint && joint.coupling && !visit(joint.coupling.leader)) return false;
    const turn = joint.type === "revolute" || joint.type === "continuous" ? Q.prepareAxisAngle(joint.axis) : null;
    links.set(id, (pose) => {
      const travel = pose.travels[id] ?? 0;
      if (joint.type === "prismatic") return { ...rest, translation: V.addScaled(rest.translation,
        Q.rotateVector(rest.rotation, joint.axis), travel) };
      const rotation = turn ? turn(travel) : pose.links[id];
      return rotation ? { ...rest, rotation: Q.multiply(rest.rotation, rotation) } : rest;
    });
    ordered.push(bone);
    visiting.delete(id);
    visited.add(id);
    return true;
  }
  for (const key of driven) if (!bones.has(key)) return null;
  for (const id of bones.keys()) if (!visit(id)) return null;
  const sites = new Map(entity.sites.map((item) => [item.id, item]));
  const effectors = new Map(entity.effectors.map((item) => [item.id, item]));
  function resolve(travels: Record<string, number>): boolean {
    for (const { bone, joint } of ordered) {
      if (joint.type === "fixed" || joint.type === "spherical") continue;
      const { coupling } = joint;
      if (coupling) travels[bone] = follower(coupling, travels[coupling.leader] ?? 0);
      const x = travels[bone] ?? 0;
      if (!Number.isFinite(x) || (joint.type !== "continuous" && (x < joint.limit.min || x > joint.limit.max)))
        return false;
    }
    for (const { bone, joint } of ordered) {
      if (!("interlock" in joint) || !joint.interlock || !travels[bone]) continue;
      const { by, free } = joint.interlock;
      const value = travels[by] ?? 0;
      if (!bones.has(by) || value < free.min || value > free.max) return false;
    }
    return true;
  }
  // ozz-animation 744eb9d local_to_model_job.cc:84-99. Compose parent
  // before child. Stop at the requested link and then place its attachment.
  function frame(pose: Pose, type: Parameters<Moved.IBody["frame"]>[0], id: string): Frame | null {
    const site = type === "site" ? sites.get(id) : undefined;
    const effector = type === "effector" ? effectors.get(id) : undefined;
    const target = type === "link" ? id : site?.link ?? effector?.link;
    if (target === undefined || !bones.has(target)) return null;
    const root = Transform.of(pose.root.position, pose.root.rotation);
    const world = new Map<string, IAutoMovieTransform>();
    for (const { bone, parent } of ordered) {
      const current = Transform.compose(parent === null ? root : world.get(parent)!, links.get(bone)!(pose));
      if (bone === target) {
        const placed = site ? Transform.compose(current, site.affordance.frame) : current;
        const result = { position: placed.translation, rotation: placed.rotation };
        return effector ? Rigid.prepareCompose(result)(effector.contact) : result;
      }
      world.set(bone, current);
    }
    return null;
  }
  return { frame, resolve };
}
