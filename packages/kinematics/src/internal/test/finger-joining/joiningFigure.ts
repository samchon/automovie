import {
  AutoMovieGeometryHumanoidJointAxes,
  AutoMovieGeometryKinematicsOperations as K,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryTransform as Transform,
} from "@automovie/geometry";
import { AutoMovieHumanoidRestFrame } from "@automovie/human";
import type {
  AutoMovieHumanoidBone as Bone,
  AutoMovieHumanSide,
  IAutoMovieBone,
  IAutoMovieJointConstraint,
  IAutoMoviePhysicalShape,
  IAutoMovieQuaternion,
  IAutoMovieSkeleton,
} from "@automovie/interface";

import type { IRig } from "../../performance/retainedRigs";

/** Metres of the test hand, whose fingers fit between each other. */
export const JOINING_FIGURE = {
  /** The knuckles from the index finger on, towards the thumb's side. */
  knuckles: [0.033, 0.011, -0.011, -0.033],
  palm: 0.09,
  segments: [0.045, 0.025, 0.02],
  finger: 0.0055,
  thickness: 0.012,
} as const;

/**
 * A hand alone, laid as in a T-pose: the fingers along X away from the body, the palm
 * down and the thumb forward. The hand bone is the root.
 */
export function joiningRig(side: AutoMovieHumanSide): IRig {
  const { knuckles, palm, segments: lengths, finger, thickness } = JOINING_FIGURE;
  const sign: number = side === "left" ? 1 : -1;
  const outward: IAutoMovieQuaternion = Q.prepareAxisAngle({ x: 0, y: 0, z: 1 })(-sign * 90);
  const aslant: IAutoMovieQuaternion = Q.multiply(Q.prepareAxisAngle({ x: 0, y: 1, z: 0 })(-sign * 45), outward);
  const wrist: Bone = `${side}Hand`;
  const bones: IAutoMovieBone[] = [{ bone: wrist, parent: null, constraint: null,
    rest: Transform.of({ x: 0, y: 0, z: 0 }, Q.identity()) }];
  const capsule = (x: number, z: number, length: number, radius: number, rotation: IAutoMovieQuaternion): IAutoMoviePhysicalShape => ({
    id: "flesh", material: "skin", kind: "capsule", radius, halfLength: length / 2,
    transform: { position: { x: sign * x, y: 0, z }, rotation },
  });
  const segments: { bone: Bone; shapes: IAutoMoviePhysicalShape[] }[] = [{ bone: wrist,
    shapes: knuckles.map((z) => capsule(0.045, z, 0.07, thickness, outward)) }];

  function digit(names: readonly Bone[], x: number, z: number, slant: number, limits: readonly IAutoMovieJointConstraint[]): void {
    const [along, aside] = [Math.cos(slant), Math.sin(slant)];
    for (const [i, bone] of names.entries()) {
      const before: number = i === 0 ? 0 : lengths[i - 1]!;
      bones.push({ bone, parent: i === 0 ? wrist : names[i - 1]!, constraint: limits[i]!,
        rest: Transform.of(i === 0 ? { x: sign * x, y: 0, z } : { x: sign * along * before, y: 0, z: aside * before }, Q.identity()) });
      const half: number = lengths[i]! / 2;
      segments.push({ bone, shapes: [capsule(along * half, aside * half, lengths[i]!, finger, slant ? aslant : outward)] });
    }
  }
  const bend = (max: number): IAutoMovieJointConstraint => ({ flexion: { min: 0, max }, abduction: null, twist: null });
  digit([`${side}ThumbMetacarpal`, `${side}ThumbProximal`, `${side}ThumbDistal`], 0.02, 0.045, Math.PI / 4, [
    { flexion: { min: -25, max: 42 }, abduction: { min: -26, max: 26 }, twist: { min: -28, max: 28 } }, bend(55), bend(80)]);
  for (const [k, name] of (["Index", "Middle", "Ring", "Little"] as const).entries())
    digit([`${side}${name}Proximal`, `${side}${name}Intermediate`, `${side}${name}Distal`], palm, knuckles[k]!, 0, [
      { flexion: { min: -20, max: 90 }, abduction: { min: -30, max: 30 }, twist: null }, bend(110), bend(80)]);

  const skeleton: IAutoMovieSkeleton = { id: `${side}-hand`, bones };
  const resolve = K.prepareResolvePose(skeleton, AutoMovieGeometryHumanoidJointAxes, AutoMovieHumanoidRestFrame);
  return {
    human: true, skeleton, resolve: (pose) => K.indexResolvedBones(resolve(pose)),
    parents: new Map(bones.map(({ bone, parent }) => [bone, parent])),
    geometry: { segments, joints: [] },
    sites: new Map([[side === "left" ? "palmLeft" : "palmRight", { bone: wrist, frame: {
      position: { x: sign * 0.045, y: -thickness, z: 0 }, rotation: { x: 0, y: 0, z: 1, w: 0 },
    } }]]),
  };
}
