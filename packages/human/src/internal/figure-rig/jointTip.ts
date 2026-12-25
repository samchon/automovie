import type {
  AutoMovieHumanJointName,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanFigure } from "./IHumanFigure";

/** The measured end of the last joint of a digit, in the T-pose. */
export function jointTip(
  joints: IHumanFigure["joints"],
  bone: AutoMovieHumanJointName,
): IAutoMovieVector3 {
  const tip = joints.find((joint) => joint.bone === bone)?.tip;
  if (!tip) throw new Error(`The figure has no measured tip of ${bone}.`);
  return { x: tip[0], y: tip[1], z: tip[2] };
}
