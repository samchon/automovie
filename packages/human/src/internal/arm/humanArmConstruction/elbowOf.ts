import type { AutoMovieVector3Tuple, IAutoMovieHumanCalibrationBone } from "@automovie/interface";
import "../../../generation/AutoMovieHumanHandEvents";
import "../../../generation/AutoMovieHumanHandSide";
import { sideHumanArmPoint } from "../AutoMovieHumanArmConstructionData";

/*
 * A side's elbow from a skeleton, in the left frame.
 * Parameter skeleton: The bind skeleton, if any.
 * Parameter side: Side.
 * Parameter sign: 1 for the left, -1 for the right.
 * Returns: The elbow, or undefined without a skeleton.
 */
export function elbowOf(
  skeleton: readonly IAutoMovieHumanCalibrationBone[] | undefined,
  side: "left" | "right",
  sign: 1 | -1,
): AutoMovieVector3Tuple | undefined {
  if (skeleton === undefined) return undefined;
  const bone: IAutoMovieHumanCalibrationBone | undefined = skeleton.find(
    (b: IAutoMovieHumanCalibrationBone): boolean =>
      b.bone === `${side}LowerArm`,
  );
  if (bone === undefined)
    throw new Error(`The skeleton lacks the ${side} elbow`);
  return sideHumanArmPoint(bone.position, sign);
}
