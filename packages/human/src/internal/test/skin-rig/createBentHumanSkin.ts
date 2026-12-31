import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRigidTransform,
} from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { HUMANOID_JOINT_AXES } from "../../humanoid-rom/HUMANOID_JOINT_AXES";
import { HUMANOID_REST_FRAMES } from "../../humanoid-rom/HUMANOID_REST_FRAMES";
import type { IHumanBone } from "../../skin-rig/IHumanBone";
import type { IHumanDerivedSkinRig } from "../../skin-rig/IHumanDerivedSkinRig";
import type { IRegisteredHumanSkinRig } from "../../skin-rig/IRegisteredHumanSkinRig";
import { registeredHumanSkinRig } from "../../skin-rig/registeredHumanSkinRig";
import { createRegisteredHumanSurvey } from "../people/createRegisteredHumanSurvey";
import { placeClinicalBones } from "./placeClinicalBones";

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
  const anglesOf = (listed: createBentHumanSkin.IAngles): createBentHumanSkin.IAngles =>
    Object.fromEntries(humanoid.bones.flatMap(({ bone, parent }) =>
      parent === null ? [] : [[bone, listed[bone] ?? [0, 0, 0]] as const]));
  const placesOf = (angles: createBentHumanSkin.IAngles): Map<string, IAutoMovieRigidTransform> =>
    new Map(placeClinicalBones(
      { skeleton: humanoid, jointAxes: HUMANOID_JOINT_AXES, restFrames: HUMANOID_REST_FRAMES }, angles,
    ).map((bone) => [bone.bone, AutoMovieGeometryRigidTransform.bone(bone)]));
  // The humanoid faces +Z and the skin faces +X.
  const facing = AutoMovieGeometryRigidTransform.prepareCompose({ position: { x: 0, y: 0, z: 0 }, rotation: QUARTER });
  const frames: Map<string, IAutoMovieRigidTransform> = new Map(
    [...placesOf(anglesOf(bound))].map(([bone, place]) => [bone, facing(place)]));

  function turnOf(bone: string, i: number): IAutoMovieQuaternion {
    const free: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.normalize({
      x: AutoMovieGeometryMath.sin(i),
      y: AutoMovieGeometryMath.cos(3 * i),
      z: AutoMovieGeometryMath.sin(2 * i),
      w: 1,
    });
    if (!reflected) return free;
    const side: number = bone.startsWith("left") ? 1 : bone.startsWith("right") ? -1 : 0;
    const of: number = side < 0 ? humanoid.bones.findIndex((other) => other.bone === `left${bone.slice(5)}`) : i;
    return AutoMovieGeometryQuaternion.normalize({
      x: side * AutoMovieGeometryMath.sin(of),
      y: side * AutoMovieGeometryMath.cos(3 * of),
      z: AutoMovieGeometryMath.sin(2 * of),
      w: 1,
    });
  }
  const worlds: Map<string, IAutoMovieRigidTransform> = new Map(
    humanoid.bones.map(({ bone }, i): [string, IAutoMovieRigidTransform] => [bone, {
      position: frames.get(bone)!.position,
      rotation: turnOf(bone, i),
    }]),
  );
  return {
    bound, humanoid, anglesOf,
    source: {
      humanoid,
      bindings: new Map([...frames].map(([bone, frame]) =>
        [bone, { joint: bone, pivot: "hips" as const, inverseBind: AutoMovieGeometryRigidTransform.inverse(frame) }])),
    },
    native: {
      jointAxes: {}, restFrames: {}, jointPositions: new Map(),
      skeleton: { id: "skin", follows: [], bones: humanoid.bones.map((bone): IHumanBone => {
        const world: IAutoMovieRigidTransform = worlds.get(bone.bone)!;
        const { position, rotation } = bone.parent === null
          ? world : AutoMovieGeometryRigidTransform.prepareRelative(worlds.get(bone.parent)!)(world);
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
    expected: (angles) => {
      const turned: Map<string, IAutoMovieRigidTransform> = placesOf(angles);
      const toHips = AutoMovieGeometryRigidTransform.prepareRelative(turned.get("hips")!);
      const onHips = AutoMovieGeometryRigidTransform.prepareCompose(frames.get("hips")!);
      // A bone rides the humanoid's as it does where the skin was bound.
      return new Map([...turned].map(([bone, place]) => [bone, AutoMovieGeometryRigidTransform.prepareCompose(onHips(toHips(place)))(
        AutoMovieGeometryRigidTransform.prepareRelative(frames.get(bone)!)(worlds.get(bone)!),
      )]));
    },
  };
}

export namespace createBentHumanSkin {
  export type IAngles = placeClinicalBones.IAngles;

  export interface ISkin {
    /** Clinical angles of the posture the skin is bound in. */
    readonly bound: IAngles;
    readonly humanoid: IRegisteredHumanSkinRig["humanoid"];
    readonly source: Pick<IRegisteredHumanSkinRig, "humanoid" | "bindings">;

    /** The skin before its joints are read at the performance's angles. */
    readonly native: IHumanDerivedSkinRig;

    /** The angles of every bone but the root, at zero unless listed. */
    readonly anglesOf: (listed: IAngles) => IAngles;

    /** Where the angles of the humanoid put the skin's bones, for hips that stay. */
    readonly expected: (angles: IAngles) => ReadonlyMap<string, IAutoMovieRigidTransform>;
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
