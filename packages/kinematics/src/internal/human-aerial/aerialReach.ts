import {
  AutoMovieGeometryFilmToleranceOperations as Tolerance,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone as Bone,
  IAutoMovieJointPose,
  IAutoMovieQuaternion as Rotation,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { IRig } from "../performance/retainedRigs";
import { aerialExterior } from "./aerialExterior";

/**
 * Where a posed and turned body first meets the surface below it, from its
 * centre of mass in world axes. Hands that lead together meet it at the middle.
 *
 * @param normal The unit normal of that surface, world axes.
 */
export function aerialReach(
  rig: IRig,
  joints: readonly IAutoMovieJointPose[],
  rotation: Rotation,
  centre: Vector,
  lead: "body" | "hands",
  normal: Vector,
): Vector | null {
  const exterior = aerialExterior(rig, joints);
  if (!exterior) return null;
  function side(bone: Bone): string | null {
    for (let at: Bone | null | undefined = bone; at; at = rig.parents.get(at))
      if (at === "leftHand" || at === "rightHand") return at;
    return null;
  }
  const height = (point: Vector): number => V.dot(point, normal);
  const lowest: Map<string, Vector> = new Map();
  for (const { bone, point, radius } of exterior.balls) {
    const group: string | null = lead === "body" ? lead : side(bone);
    if (!group) continue;
    const arm = V.addScaled(Q.rotateVector(rotation, V.subtract(point, centre)), normal, -radius);
    const low = lowest.get(group);
    if (!low || height(arm) < height(low)) lowest.set(group, arm);
  }
  const points = [...lowest.values()].sort((a, b) => height(a) - height(b));
  const first = points[0];
  if (!first) return null;
  const leading = points.filter((point) => height(point) - height(first) <= Tolerance.FILM_SITE);
  const middle = V.scale(leading.reduce((total, point) => V.add(total, point)), 1 / leading.length);
  return V.addScaled(middle, normal, height(first) - height(middle));
}
