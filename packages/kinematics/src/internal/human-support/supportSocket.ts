import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryRigidTransform as Rigid,
} from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { rigSite, type IRig } from "../performance/retainedRigs";

// Drake a09e1934 math/rigid_transform.h:760-769,809-817 and
// math/test/rigid_transform_test.cc:446-514. A toe socket belongs to the toes.
// Express it about the ankle for IK in the posture that carries the contact.
export function supportSocket(
  rig: IRig,
  bones: IAutoMovieResolvedBones,
  bone: AutoMovieHumanoidBone,
  name: string,
): IAutoMovieRigidTransform | undefined {
  const site = rig.sites.get(name);
  if (!site) return undefined;
  if (site.bone === bone) return site.frame;
  const carrier = bones[Index[bone]];
  const frame = rigSite(rig, bones, name);
  return carrier && frame
    ? Rigid.prepareRelative(Rigid.bone(carrier))(frame)
    : undefined;
}
