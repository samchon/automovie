import { AutoMovieGeometryRigidTransform as Rigid } from "@automovie/geometry";
import type {
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";

import type { IRig } from "./IRig";

export function projectPolygon(
  rig: IRig, root: Frame, bones: IAutoMovieResolvedBones,
): Reader.ISubject["polygon"] {
  if (!rig.display) return null;
  const world = Rigid.prepareCompose(root);
  return rig.display.posed(bones.map((bone) => {
    if (!bone) return undefined;
    const pose = world({ position: bone.worldPosition, rotation: bone.worldRotation });
    return { ...bone, worldPosition: pose.position, worldRotation: pose.rotation };
  }));
}
