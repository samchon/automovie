import {
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryPhysics as Physics,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone as Bone,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBones,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import { prepareSupportBalanceModel } from "../human-support/prepareSupportBalanceModel";
import type { IRig } from "../performance/retainedRigs";

const UP: Vector = { x: 0, y: 1, z: 0 };

/**
 * Tilt a lying body until it bears on both sides of its centre of mass.
 *
 * A body that lies at a right angle can stand on one vertex, over which it would
 * rock. It rests where one solid toward the head and one toward the feet touch the
 * same level, as `prepareLieDown` rests a body that rolls onto its back.
 *
 * @param props.bones The body's pose in the frame of its root.
 * @param props.bears Whether the solids of a bone count.
 * @returns The tilted rotation. A body without masses, or without solids on both sides, keeps its own.
 */
export function tiltFloorRest(props: {
  rig: IRig;
  rotation: IAutoMovieQuaternion;
  bones: IAutoMovieResolvedBones;
  bears: (bone: Bone) => boolean;
}): IAutoMovieQuaternion {
  const { rig, rotation, bones, bears } = props;
  const centre: Vector | undefined = prepareSupportBalanceModel(rig)
    ?.enclosure({ position: { x: 0, y: 0, z: 0 }, rotation }, bones)?.center;
  const level: Vector = V.horizontal(Q.rotateVector(rotation, UP));
  if (!centre || !(V.length(level) > 0)) return rotation;
  const headward: Vector = V.normalize(level);
  const points = ((rig.geometry ?? rig.segments ?? rig.profile)?.segments ?? []).flatMap(
    (segment) => {
      const link = bones[Index[segment.bone as Bone]];
      if (!link || !bears(segment.bone as Bone)) return [];
      const place = Rigid.preparePoint(Rigid.bone(link));
      return segment.shapes.flatMap((shape) => {
        const { points: vertices, radius } = Physics.modelSolidCore(shape);
        return vertices.map((vertex) => {
          const point: Vector = V.subtract(
            Q.rotateVector(rotation, place(vertex)),
            centre,
          );
          return { along: V.dot(point, headward), height: point.y, radius };
        });
      });
    },
  );
  const tilt = Q.prepareAxisAngle(V.cross(headward, UP));
  let low: number = -90, high: number = 90, angle: number = 0;
  while (low < angle && angle < high) {
    const cos: number = Math.cos(angle * Q.DEG2RAD), sin: number = Math.sin(angle * Q.DEG2RAD);
    let head: number = Infinity, feet: number = Infinity;
    for (const { along, height, radius } of points) {
      const lowest: number = height * cos + along * sin - radius;
      if (along > 0) head = Math.min(head, lowest);
      else feet = Math.min(feet, lowest);
    }
    if (!Number.isFinite(head + feet)) return rotation;
    if (Math.abs(head - feet) <= Film.FILM_REFINEMENT) break;
    // A positive angle raises the head.
    if (head < feet) low = angle;
    else high = angle;
    angle = (low + high) / 2;
  }
  return angle === 0
    ? rotation
    : Q.normalize(Q.multiply(tilt(angle), rotation));
}
