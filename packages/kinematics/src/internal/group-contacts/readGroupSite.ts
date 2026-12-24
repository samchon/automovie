import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieResolvedBone,
  IAutoMovieRigidTransform,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

import type { IGroupSite } from "./IGroupSite";

export function readGroupSite(
  site: IGroupSite,
  subject: Reader.ISubject,
): Reader.IMaterialPoint {
  const bone: IAutoMovieResolvedBone = subject.bones![Index[site.bone]]!;
  const frame: IAutoMovieRigidTransform = Rigid.prepareCompose(subject.root)({
    position: bone.worldPosition,
    rotation: bone.worldRotation,
  });
  return {
    point: V.add(frame.position, Q.rotateVector(frame.rotation, site.point)),
    normal: Q.rotateVector(frame.rotation, site.normal),
  };
}
