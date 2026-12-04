import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { preparePoseBones } from "../../internal/body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../../internal/body-kinematics/prepareResolveHumanPosture";
import { HUMAN_TRAVEL_FEET as FEET } from "../locomotion/HUMAN_TRAVEL_FEET";

/*
 * The entry a measured route sets out from when it states a stance: the body
 * standing at rest in that posture, its solved pose, each foot planted on the
 * ground where the posture puts it, and nothing moving.
 */
export function prepareStoodHumanTravel(
  context: IAutoMovieMotionHumanActionContext,
): (
  posture: IAutoMovieMotionHumanPosture,
) => IAutoMovieMotionHumanActionContext["entry"] {
  const entry: IAutoMovieMotionHumanActionContext["entry"] = context.entry;
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(context.body);
  const bonesOf: ReturnType<typeof preparePoseBones> = preparePoseBones(
    context.body,
    FEET,
  );
  const still: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  return (posture) => {
    const pose: IAutoMovieMotionHumanActionContext["entry"]["pose"] =
    resolve(posture).pose;
    const bones: IAutoMovieResolvedBones = bonesOf(pose);
    function foot(
    was: IAutoMovieMotionHumanActionContext["entry"]["feet"][AutoMovieHumanSide],
    bone: IAutoMovieResolvedBone,
  ): IAutoMovieMotionHumanActionContext["entry"]["feet"][AutoMovieHumanSide] {
      return {
        ...was,
        ankle: bone.worldPosition,
        rotation: bone.worldRotation,
        planted: true,
        velocity: still,
        acceleration: still,
        spin: still,
      };
    }
    return {
      ...entry,
      posture,
      pose,
      velocity: { ...entry.velocity, linear: still },
      feet: {
        left: foot(entry.feet.left, bones[AutoMovieEngineBoneIndex.leftFoot]!),
        right: foot(
          entry.feet.right,
          bones[AutoMovieEngineBoneIndex.rightFoot]!,
        ),
      },
      supports: [
        { part: "leftFoot", kind: "plant", support: { kind: "ground" } },
        { part: "rightFoot", kind: "plant", support: { kind: "ground" } },
      ],
      base: { kind: "standing" },
    };
  };
}
