import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResolvedBone,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IGroupSite } from "./IGroupSite";

export function readGroupSite(
  site: IGroupSite,
  subject: Reader.ISubject,
  offset?: IAutoMovieVector3,
): Reader.IMaterialPoint {
  const bone: IAutoMovieResolvedBone = subject.bones![Index[site.bone]]!;
  const frame: IAutoMovieRigidTransform = Rigid.prepareCompose(subject.root)({
    position: bone.worldPosition, rotation: bone.worldRotation,
  });
  const origin: IAutoMovieVector3 = offset ? V.add(frame.position, offset) : frame.position;
  return {
    point: V.add(origin, Q.rotateVector(frame.rotation, site.point)),
    normal: Q.rotateVector(frame.rotation, site.normal),
  };
}
