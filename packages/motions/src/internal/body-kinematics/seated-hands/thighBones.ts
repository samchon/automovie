import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
} from "@automovie/interface";

/**
 * Surface bones and knees determine targets; hanging origins also need
 * wrists. A bone named twice is posed once by the demand's ancestor closure.
 */
export function thighBones(
  body: IAutoMovieMotionHumanBody,
  sides: readonly AutoMovieHumanSide[],
  wrists: boolean,
): readonly AutoMovieHumanoidBone[] {
  return sides.flatMap(
    (side: AutoMovieHumanSide): readonly AutoMovieHumanoidBone[] =>
      side === "left"
        ? [
            body.surfaces.regions.thighFrontLeft.bone,
            "leftLowerLeg",
            "leftUpperArm",
            ...(wrists ? (["leftHand"] as const) : []),
          ]
        : [
            body.surfaces.regions.thighFrontRight.bone,
            "rightLowerLeg",
            "rightUpperArm",
            ...(wrists ? (["rightHand"] as const) : []),
          ],
  );
}
