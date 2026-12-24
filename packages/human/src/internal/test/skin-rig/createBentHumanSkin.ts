import {
  AutoMovieGeometryKinematicsOperations as K,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as R,
} from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieJointPose,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieSkeleton,
} from "@automovie/interface";

import { AutoMovieHumanoidRestFrame } from "../../../rom/AutoMovieHumanoidRestFrame";
import type { IHumanDerivedSkinRig } from "../../skin-rig/IHumanDerivedSkinRig";
import type { IRegisteredHumanSkinRig } from "../../skin-rig/IRegisteredHumanSkinRig";
import { registeredHumanSkinRig } from "../../skin-rig/registeredHumanSkinRig";
import { createRegisteredHumanSurvey } from "../people/createRegisteredHumanSurvey";
import { AutoMovieHumanoidJointAxes } from "../../../rom/AutoMovieHumanoidJointAxes";

/**
 * Bind a synthetic skin in a posture of known clinical angles.
 *
 * Its bones have frames of their own, and an elbow turns aside less than it
 * twists where every other joint twists least.
 *
 * @param bound The posture, by default one whose sides differ.
 * @param reflected Whether the frames of a pair of limbs reflect each other in
 *   their own z, which points to the side.
 */
export function createBentHumanSkin(
  bound: createBentHumanSkin.IAngles = BOUND,
  reflected: boolean = false,
): createBentHumanSkin.ISkin {
  const { skeleton, bind } = createRegisteredHumanSurvey();
  const { humanoid } = registeredHumanSkinRig(skeleton, bind!, "skin");
  const body = K.prepareResolvePose(humanoid, AutoMovieHumanoidJointAxes, AutoMovieHumanoidRestFrame);
  function poseOf(listed: createBentHumanSkin.IAngles): IAutoMoviePose {
    return {
      skeleton: "skin", root: null,
      joints: humanoid.bones.filter(({ parent }) => parent !== null).map(({ bone }): IAutoMovieJointPose => {
        const [flexion, abduction, twist] = listed[bone] ?? [0, 0, 0];
        return { bone, flexion, abduction, twist };
      }),
    };
  }
  const placesOf = (pose: IAutoMoviePose): Map<AutoMovieHumanoidBone, IAutoMovieRigidTransform> =>
    new Map(body(pose).map((bone) => [bone.bone, R.bone(bone)]));
  // The humanoid faces +Z and the skin faces +X.
  const facing = R.prepareCompose({ position: { x: 0, y: 0, z: 0 }, rotation: QUARTER });
  const frames: Map<AutoMovieHumanoidBone, IAutoMovieRigidTransform> = new Map(
    [...placesOf(poseOf(bound))].map(([bone, place]) => [bone, facing(place)]));

  function turnOf(bone: AutoMovieHumanoidBone, i: number): IAutoMovieQuaternion {
    const free: IAutoMovieQuaternion = Q.normalize({ x: Math.sin(i), y: Math.cos(3 * i), z: Math.sin(2 * i), w: 1 });
    if (!reflected) return free;
    const side: number = bone.startsWith("left") ? 1 : bone.startsWith("right") ? -1 : 0;
    const of: number = side < 0 ? humanoid.bones.findIndex((other) => other.bone === `left${bone.slice(5)}`) : i;
    return Q.normalize({ x: side * Math.sin(of), y: side * Math.cos(3 * of), z: Math.sin(2 * of), w: 1 });
  }
  const worlds: Map<AutoMovieHumanoidBone, IAutoMovieRigidTransform> = new Map(
    humanoid.bones.map(({ bone }, i): [AutoMovieHumanoidBone, IAutoMovieRigidTransform] => [bone, {
      position: frames.get(bone)!.position,
      rotation: turnOf(bone, i),
    }]),
  );
  return {
    bound, humanoid, poseOf,
    source: {
      humanoid,
      bindings: new Map([...frames].map(([bone, frame]) =>
        [bone, { joint: bone, pivot: "hips" as const, inverseBind: R.inverse(frame) }])),
    },
    native: {
      jointAxes: {}, restFrames: {}, jointPositions: new Map(),
      skeleton: { id: "skin", bones: humanoid.bones.map((bone): IAutoMovieBone => {
        const world: IAutoMovieRigidTransform = worlds.get(bone.bone)!;
        const { position, rotation } = bone.parent === null
          ? world : R.prepareRelative(worlds.get(bone.parent)!)(world);
        return {
          ...bone,
          rest: { translation: position, rotation, scale: { x: 1, y: 1, z: 1 } },
          constraint: {
            flexion: RANGE,
            abduction: bone.bone.endsWith("LowerArm") ? { min: -10, max: 10 } : RANGE,
            twist: { min: -45, max: 45 },
          },
        };
      }) },
    },
    expected: (pose) => {
      const turned: Map<AutoMovieHumanoidBone, IAutoMovieRigidTransform> = placesOf(pose);
      const toHips = R.prepareRelative(turned.get("hips")!);
      const onHips = R.prepareCompose(frames.get("hips")!);
      // A bone rides the humanoid's as it does where the skin was bound.
      return new Map([...turned].map(([bone, place]) => [bone, R.prepareCompose(onHips(toHips(place)))(
        R.prepareRelative(frames.get(bone)!)(worlds.get(bone)!),
      )]));
    },
  };
}

export namespace createBentHumanSkin {
  export type IAngles = Partial<Record<
    AutoMovieHumanoidBone, readonly [flexion: number, abduction: number, twist: number]
  >>;

  export interface ISkin {
    /** Clinical angles of the posture the skin is bound in. */
    readonly bound: IAngles;
    readonly humanoid: IAutoMovieSkeleton;
    readonly source: Pick<IRegisteredHumanSkinRig, "humanoid" | "bindings">;

    /** The skin before its joints are read at the performance's angles. */
    readonly native: IHumanDerivedSkinRig;

    /** A pose that names every bone but the root, at zero unless listed. */
    readonly poseOf: (listed: IAngles) => IAutoMoviePose;

    /** Where a pose of the humanoid puts the skin's bones, for hips that stay. */
    readonly expected: (pose: IAutoMoviePose) => ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieRigidTransform>;
  }
}

const QUARTER: IAutoMovieQuaternion = { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 };

const RANGE = { min: -90, max: 90 };

const BOUND: createBentHumanSkin.IAngles = {
  leftUpperLeg: [1.3, 3.8, 0], rightUpperLeg: [-2, 5, 0], leftLowerLeg: [4, 0, 0],
  leftFoot: [-1.3, -3.8, 0], rightFoot: [2, -5, 0],
  leftUpperArm: [0, 40, 0], rightUpperArm: [0, 45, 0], leftLowerArm: [36, 0, -14], rightLowerArm: [45, 0, 0],
  leftIndexIntermediate: [15, 0, 0],
};
