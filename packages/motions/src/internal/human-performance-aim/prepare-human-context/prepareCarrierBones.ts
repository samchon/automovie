import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanComposed,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { preparePoseBones } from "../../body-kinematics/preparePoseBones";
import { preparePosedHumanFrame } from "../../frame-composition/preparePosedHumanFrame";

/** Project a carried prop on the pose the overlay is laid over. */
export function prepareCarrierBones(
  body: IAutoMovieMotionHumanBody,
  carrier: IAutoMovieMotionHumanComposed,
): (
  requested?: readonly AutoMovieHumanoidBone[],
) => (t: number) => IAutoMovieResolvedBones {
  const pose: ReturnType<typeof preparePosedHumanFrame> =
    preparePosedHumanFrame(body);
  return (requested) => {
    const bones: ReturnType<typeof preparePoseBones> = preparePoseBones(
      body,
      requested,
    );
    return (t: number): IAutoMovieResolvedBones =>
      bones(pose(carrier.read(t).posture));
  };
}
