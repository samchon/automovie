import { AutoMovieGeometryRigidTransform as Rigid } from "@automovie/geometry";
import type {
  IAutoMovieRigidTransform as Frame,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

import type { IRig } from "./IRig";

export function projectPolygon(
  rig: IRig, root: Frame, bones: IAutoMovieResolvedBones,
): Reader.ISubject["polygon"] {
  if (!rig.display) return null;
  const world = Rigid.prepareCompose(root);
  const len = bones.length;
  const posed: (IAutoMovieResolvedBone | undefined)[] = new Array(len);
  const local: { position: Frame["position"]; rotation: Frame["rotation"] } = {
    position: root.position,
    rotation: root.rotation,
  };
  for (let i = 0; i < len; ++i) {
    const bone = bones[i];
    if (!bone) continue;
    local.position = bone.worldPosition;
    local.rotation = bone.worldRotation;
    const pose = world(local);
    posed[i] =
      { ...bone, worldPosition: pose.position, worldRotation: pose.rotation };
  }
  return rig.display.posed(posed);
}
