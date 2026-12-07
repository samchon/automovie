import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanCalibrationBone,
  IAutoMovieHumanLegAxis,
} from "@automovie/interface";

/** The hip, knee and ankle of a side, read in the canonical frame. */
export function humanLegChainJoints(
  skeleton: readonly IAutoMovieHumanCalibrationBone[],
  side: "left" | "right",
  sign: 1 | -1,
): IAutoMovieHumanLegAxis.IJoints {
  function at(name: string): AutoMovieVector3Tuple {
    const bone: IAutoMovieHumanCalibrationBone | undefined = skeleton.find(
      (b: IAutoMovieHumanCalibrationBone): boolean =>
        b.bone === `${side}${name}`,
    );
    if (bone === undefined)
      throw new Error(`The skeleton lacks the ${side} ${name}`);
    return [bone.position[0], bone.position[1], sign * bone.position[2]];
  }
  return { hip: at("UpperLeg"), knee: at("LowerLeg"), ankle: at("Foot") };
}
