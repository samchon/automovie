import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone as Bone,
  IAutoMovieJointPose,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import { floorAttitude } from "../floor-descent/floorAttitude";
import type { IFloorRest } from "../floor-descent/IFloorRest";
import { prepareFloorLowest } from "../floor-descent/prepareFloorLowest";
import { prepareFloorRests } from "../floor-descent/prepareFloorRests";
import type { ITravelPose } from "../human-travel/ITravelPose";
import type { IRig } from "../performance/retainedRigs";
import type { IForceAnswer } from "./IForceAnswer";
import { readTopple } from "./readTopple";

const UP: Vector = { x: 0, y: 1, z: 0 };

/** A body on its way to the floor. */
interface IToppledBody {
  /** How it lies in the end. */
  readonly rest: IFloorRest;
  /** The body some seconds after its base broke. */
  at(second: number): ITravelPose;
}

/**
 * Prepare the way of a body that goes down over its feet.
 *
 * It lands on the front, the back or the side that faces the floor along the
 * fall, with its head away from the feet. The attitude and the joints turn over
 * the same share as the falling pendulum, the pelvis goes along by the
 * pendulum's reach, and the lowest solid of the body stays on the floor.
 *
 * @returns The way, or the reason why the body has none.
 */
export function prepareToppledBody({ rig, root, joints, fall: { direction, topple } }: {
  rig: IRig;
  root: Frame;
  joints: readonly IAutoMovieJointPose[];
  fall: IForceAnswer.IFall;
}): IToppledBody | string {
  const resolve = rig.resolve!;
  const skeleton: string = rig.skeleton!.id;
  const local: Vector = Q.rotateVector(Q.inverse(root.rotation), direction);
  const rest: IFloorRest | string = prepareFloorRests(rig)(Math.abs(local.z) >= Math.abs(local.x)
    ? local.z > 0 ? "prone" : "supine" : local.x > 0 ? "lateralLeft" : "lateralRight");
  if (typeof rest === "string") return rest;
  const lowest = prepareFloorLowest(rig, rest.bearings, false);
  const hips = resolve({ skeleton, root: null, joints: [...joints] })[Index.hips];
  if (!lowest || !hips) return "The falling body has no measured surface.";
  const level: IAutoMovieQuaternion = Q.multiply(floorAttitude(Q.identity(), 0, rest.pitch, 0), Q.prepareAxisAngle(UP)(rest.turn));
  const lying: IAutoMovieQuaternion = Q.multiply(
    Q.prepareAxisAngle(UP)(V.heading(direction) - V.heading(Q.rotateVector(level, UP))), level);
  const turn = Q.prepareSlerp(root.rotation, lying);
  const start: Vector = Rigid.preparePoint(root)(hips.worldPosition);
  const standing: ReadonlyMap<Bone, IAutoMovieJointPose> = new Map(joints.map((joint) => [joint.bone, joint]));
  const goal = Object.entries(rest.joints) as [Bone, readonly [number, number, number]][];
  const fallen: (second: number) => number = readTopple(topple);
  return { rest, at(second) {
    const angle: number = fallen(second);
    const share: number = angle / (Math.PI / 2);
    const rotation: IAutoMovieQuaternion = turn(share);
    const posed: IAutoMovieJointPose[] = goal.map(([bone, angles]) => {
      const from: IAutoMovieJointPose | undefined = standing.get(bone);
      const mix = (a: number | null | undefined, b: number): number => (a ?? 0) + (b - (a ?? 0)) * share;
      return { bone, flexion: mix(from?.flexion, angles[0]), abduction: mix(from?.abduction, angles[1]), twist: mix(from?.twist, angles[2]) };
    });
    const moved: ReadonlySet<Bone> = new Set(goal.map(([bone]) => bone));
    const bones = resolve({ skeleton, root: null, joints: [...joints.filter(({ bone }) => !moved.has(bone)), ...posed] });
    const pelvis: Vector = Q.rotateVector(rotation, bones[Index.hips]!.worldPosition);
    const over: Vector = V.addScaled(start, direction, topple.height * Math.sin(angle));
    return { joints: posed, limbs: {}, velocity: null, angularVelocity: V.scale(UP, 0),
      root: { rotation, position: { x: over.x - pelvis.x, y: root.position.y - lowest(bones, rotation), z: over.z - pelvis.z } } };
  } };
}
