import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryPhysics as Physics,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone as Bone,
  IAutoMovieMotionHumanPerformance as Human,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieRigidTransform,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { IGroupMember } from "./IGroupMember";
import type { IGroupSite } from "./IGroupSite";

export function prepareGroupSite(
  member: IGroupMember,
  endpoint: Human.IGroupContactEndpoint,
): IGroupSite | null {
  const { index, entry, rig } = member;
  let bone: Bone;
  let point: Vector;
  let normal: Vector;
  if (endpoint.region !== undefined) {
    const site = rig.sites.get(endpoint.region);
    if (!site) return null;
    bone = site.bone;
    const part: Human.IGroupRegion["part"] = endpoint.part;
    let carrier: Bone | null | undefined = bone;
    if (part === "leftHand" || part === "rightHand") {
      let remaining: number = rig.parents.size;
      while (carrier && carrier !== part && remaining-- > 0)
        carrier = rig.parents.get(carrier);
    }
    if (!(carrier === part || (part === "seat" && bone === "hips") ||
      (part === "back" &&
        (bone === "spine" ||
        bone === "chest" ||
        bone === "upperChest"))))
      return null;
    point = site.frame.position;
    normal = Q.rotateVector(site.frame.rotation, { x: 0, y: 1, z: 0 });
  } else {
    // JoltPhysics 7f019b73 Jolt/Geometry/GJKClosestPoint.h:228-241,
    // UnitTests/Geometry/GJKTests.cpp:107-142. Select once in body space.
    // Freeze the support in its carrier, including the first of equal extrema.
    const direction: Vector = {
      x: endpoint.lateral === "left" ? 1 : -1,
      y: 0,
      z: 0,
    };
    const relative: ReturnType<typeof Rigid.prepareRelative> = Rigid.prepareRelative(
      entry.subject.root,
    );
    let greatest: number = -Infinity;
    let selected: Bone | undefined;
    let support: Vector | undefined;
    for (const solid of member.solids) {
      const frame: IAutoMovieRigidTransform = relative(solid.shape.frame);
      const candidate: Vector = Physics.preparePhysicalShapeSupport(solid.physical)(
        frame,
        direction,
      );
      const extent: number = V.dot(candidate, direction);
      if (extent > greatest) {
        selected = solid.bone;
        support = candidate;
        greatest = extent;
      }
    }
    if (!selected || !support) return null;
    bone = selected;
    const joint: IAutoMovieResolvedBone = entry.subject.bones![Index[bone]]!;
    const inverse: IAutoMovieQuaternion = Q.inverse(joint.worldRotation);
    point = Q.rotateVector(inverse, V.subtract(support, joint.worldPosition));
    normal = Q.rotateVector(inverse, direction);
  }
  const rates: ReturnType<IGroupMember["rates"]> = member.rates(
    bone,
    V.length(point),
  );
  return rates ? { index, bone, point, normal, ...rates } : null;
}
