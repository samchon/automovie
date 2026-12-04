import type { IAutoMovieHumanCalibrationBone, IAutoMovieHumanLegAxis } from "@automovie/interface";

import type { Vec3 } from "./Vec3";

export function joints(
  skeleton: readonly IAutoMovieHumanCalibrationBone[],
  side: "left" | "right",
  sign: 1 | -1,
): IAutoMovieHumanLegAxis.IJoints {
  function at(name: string): Vec3 {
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
