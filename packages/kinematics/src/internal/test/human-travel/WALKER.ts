import {
  AutoMovieGeometryHumanoidJointAxes,
  AutoMovieGeometryKinematicsOperations as K,
  AutoMovieGeometryTransform as Transform,
} from "@automovie/geometry";
import { AutoMovieHumanoidRestFrame } from "@automovie/human";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
  IAutoMovieSkeleton,
} from "@automovie/interface";

import type { IRig } from "../../performance/retainedRigs";

function link(bone: AutoMovieHumanoidBone, parent: AutoMovieHumanoidBone | null, x: number, y: number): IAutoMovieBone {
  return { bone, parent, constraint: null, rest: { ...Transform.identity(), translation: { x, y, z: 0 } } };
}

const SKELETON: IAutoMovieSkeleton = { id: "walker", bones: [
  link("hips", null, 0, 0.9),
  ...([["left", 1], ["right", -1]] as const).flatMap(([side, sign]): IAutoMovieBone[] => [
    link(`${side}UpperLeg`, "hips", 0.1 * sign, 0), link(`${side}LowerLeg`, `${side}UpperLeg`, 0, -0.4),
    link(`${side}Foot`, `${side}LowerLeg`, 0, -0.4),
    link(`${side}UpperArm`, "hips", 0.2 * sign, 0.5), link(`${side}LowerArm`, `${side}UpperArm`, 0, -0.3),
  ]),
] };
const RESOLVE = K.prepareResolvePose(SKELETON, AutoMovieGeometryHumanoidJointAxes, AutoMovieHumanoidRestFrame);

/**
 * A walker in round numbers, whose root stands on the floor between its soles.
 *
 * The hips are 0.9 m high, the soles 0.2 m apart and the straight legs 0.8 m long.
 */
export const WALKER: IRig = {
  human: true, skeleton: SKELETON,
  parents: new Map(SKELETON.bones.map(({ bone, parent }) => [bone, parent])),
  measures: new Map([["footBreadth", 0.1]]),
  sites: new Map(([["Left", "leftFoot"], ["Right", "rightFoot"]] as const).flatMap(([side, bone]) =>
    ([["sole", 0], ["heel", -0.1], ["ball", 0.08], ["toe", 0.14]] as const).map(([name, z]) => [name + side, { bone,
      frame: { position: { x: 0, y: -0.1, z }, rotation: { x: 0, y: 0, z: 1, w: 0 } } }] as const))),
  resolve: (pose: IAutoMoviePose): IAutoMovieResolvedBones => K.indexResolvedBones(RESOLVE(pose)),
};
