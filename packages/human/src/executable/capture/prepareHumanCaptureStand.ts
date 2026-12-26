import type { IAutoMovieHumanBodyMeasures, IAutoMovieResolvedBone } from "@automovie/interface";

import type { IHumanCaptureStand } from "./IHumanCaptureStand";
import { closeHumanLegs } from "./closeHumanLegs";
import { hangHumanArm } from "./hangHumanArm";

/**
 * How one person stands relaxed, from the measures of the body and the joints of its bound skin.
 *
 * @param bones Joints of the skin at rest, in metres with the lateral axis to the right.
 */
export function prepareHumanCaptureStand(
  measures: IAutoMovieHumanBodyMeasures, bones: readonly Pick<IAutoMovieResolvedBone, "bone" | "worldPosition">[],
): IHumanCaptureStand {
  const jointOf = (name: string): { readonly height: number; readonly aside: number } => {
    const { y, z } = bones.find(({ bone }) => bone === name)!.worldPosition;
    return { height: 1000 * y, aside: 1000 * Math.abs(z) };
  };
  return {
    UpperArm: hangHumanArm(measures, jointOf("rightUpperArm")),
    ...closeHumanLegs(measures, { hip: jointOf("rightUpperLeg"), knee: jointOf("rightLowerLeg"), ankle: jointOf("rightFoot") }),
  };
}
