import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryPhysics as Physics,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryFilmToleranceOperations as Tolerance,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone as Bone,
  IAutoMovieJointPose,
  IAutoMovieQuaternion as Rotation,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { IRig } from "../performance/retainedRigs";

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
  const { geometry, resolve, skeleton, parents } = rig;
  if (!geometry || !resolve || !skeleton) return null;
  const bones = resolve({
    skeleton: skeleton.id,
    root: null,
    joints: [...joints],
  });
  function side(bone: Bone): string | null {
    for (let at: Bone | null | undefined = bone; at; at = parents.get(at))
      if (at === "leftHand" || at === "rightHand") return at;
    return null;
  }
  const lowest: Map<string, Vector> = new Map();
  for (const segment of geometry.segments) {
    const carrier = skeleton.bones.find(
      ({ bone }) => bone === segment.bone,
    )?.bone;
    const bone = carrier && bones[Index[carrier]];
    const group: string | null = lead === "body"
      ? lead
      : carrier
        ? side(carrier)
        : null;
    if (!bone || !group) continue;
    const place = Rigid.preparePoint(Rigid.bone(bone));
    for (const shape of segment.shapes) {
      const core = Physics.modelSolidCore(shape);
      for (const point of core.points) {
        const arm = Q.rotateVector(rotation, V.subtract(place(point), centre));
        const low = lowest.get(group);
        if (!low || arm.y - core.radius < low.y)
          lowest.set(group, { ...arm, y: arm.y - core.radius });
      }
    }
  }
  const points = [...lowest.values()].sort((a, b) => a.y - b.y);
  const first = points[0];
  if (!first) return null;
  const leading = points.filter(({ y }) => y - first.y <= Tolerance.FILM_SITE);
  const sum = leading.reduce((total, point) => V.add(total, point));
  return { ...V.scale(sum, 1 / leading.length), y: first.y };
}
