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
 */
export function aerialReach(
  rig: IRig,
  joints: readonly IAutoMovieJointPose[],
  rotation: Rotation,
  centre: Vector,
  lead: "body" | "hands",
): Vector | null {
  const exterior = aerialExterior(rig, joints);
  if (!exterior) return null;
  function side(bone: Bone): string | null {
    for (let at: Bone | null | undefined = bone; at; at = rig.parents.get(at))
      if (at === "leftHand" || at === "rightHand") return at;
    return null;
  }
  const lowest: Map<string, Vector> = new Map();
  for (const { bone, point, radius } of exterior.balls) {
    const group: string | null = lead === "body" ? lead : side(bone);
    if (!group) continue;
    const arm = Q.rotateVector(rotation, V.subtract(point, centre));
    const low = lowest.get(group);
    if (!low || arm.y - radius < low.y) lowest.set(group, { ...arm, y: arm.y - radius });
  }
  const points = [...lowest.values()].sort((a, b) => a.y - b.y);
  const first = points[0];
  if (!first) return null;
  const leading = points.filter(({ y }) => y - first.y <= Tolerance.FILM_SITE);
  const sum = leading.reduce((total, point) => V.add(total, point));
  return { ...V.scale(sum, 1 / leading.length), y: first.y };
}
