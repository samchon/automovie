import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineRigidTransform,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { preparePoseBones } from "../../body-kinematics/preparePoseBones";
import type { prepareReadHumanFrame } from "../../frame-composition/prepareReadHumanFrame";

/**
 * Prepare a displayed bone's frame.
 *
 * @param body The canonical motion body.
 * @param bone The bone carrying the weapon.
 * @param frame The person's displayed frame by film seconds.
 * @returns The reader of the bone's world frame by film seconds.
 */
export function prepareCarried(
  body: IAutoMovieMotionHumanBody,
  bone: AutoMovieHumanoidBone,
  frame: ReturnType<typeof prepareReadHumanFrame>,
): (t: number) => IAutoMovieRigidTransform {
  const requested: readonly AutoMovieHumanoidBone[] = [bone];
  const index: number = AutoMovieEngineBoneIndex[bone];
  const posed: ReturnType<typeof preparePoseBones> = preparePoseBones(
    body,
    requested,
  );
  return (t: number): IAutoMovieRigidTransform =>
    AutoMovieEngineRigidTransform.bone(posed(frame(t).pose)[index]!);
}
