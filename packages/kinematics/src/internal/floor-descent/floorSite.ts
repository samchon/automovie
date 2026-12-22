import { AutoMovieGeometryQuaternion as Q } from "@automovie/geometry";
import type { AutoMovieHumanoidBone, IAutoMovieRigidTransform } from "@automovie/interface";

import type { IRig } from "../performance/retainedRigs";

/** Find a bearing site in its bone. A bone's own name stands for its origin. */
export function floorSite(rig: IRig, name: string): { bone: AutoMovieHumanoidBone; frame: IAutoMovieRigidTransform } | undefined {
  const bone = name as AutoMovieHumanoidBone;
  return rig.sites.get(name) ??
    (rig.parents.has(bone) ? { bone, frame: { position: { x: 0, y: 0, z: 0 }, rotation: Q.identity() } } : undefined);
}
