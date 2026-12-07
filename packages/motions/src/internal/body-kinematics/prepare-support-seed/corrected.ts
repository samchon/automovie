import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import type {
  prepareHumanCollidersLowest,
} from "../../collider-placement/bounds/prepareHumanCollidersLowest";
import { listResolvedBones } from "../../prop-interception/listResolvedBones";
import type { IEffector } from "./IEffector";

/**
 * How far an effector lies from its target on posed bones.
 */
export function corrected(
  lowest: ReturnType<typeof prepareHumanCollidersLowest>,
  bones: IAutoMovieResolvedBones,
  { target, index, limb, floor, x, y, z }: IEffector,
): IAutoMovieVector3 {
  const frame: IAutoMovieResolvedBone = bones[index]!;
  const current: IAutoMovieVector3 =
    target.point === undefined
      ? frame.worldPosition
      : AutoMovieEngineVector3.add(
          frame.worldPosition,
          AutoMovieEngineQuaternion.rotateVector(
            frame.worldRotation,
            target.point,
          ),
        );
  return {
    x: x ? target.goal.x - current.x : 0,
    y: floor
      ? -lowest(listResolvedBones([frame, bones[limb!.endAt]!]))
      : y
        ? target.goal.y - current.y
        : 0,
    z: z ? target.goal.z - current.z : 0,
  };
}
