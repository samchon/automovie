import { AutoMovieGeometryUnitStepOperations } from "@automovie/geometry";

import type { IHumanFaceLandmarks } from "./IHumanFaceLandmarks";

/**
 * How much of a rest surface point belongs to the bare face, in `[0, 1]`.
 *
 * It fades by how far the surface faces forward, into the top of the forehead and in
 * the same way below the chin.
 *
 * @reference [UMA](https://github.com/umasteeringgroup/UMA): both fades. It gives the neck
 *   no zone
 *
 * @param face Wearer's landmarks.
 * @param up Rest height, millimetres.
 * @param facing Forward component of the unit surface normal.
 */
export function weighHumanFaceSkin(
  face: Pick<IHumanFaceLandmarks, "foreheadTop" | "menton">,
  up: number,
  facing: number,
): number {
  return (
    AutoMovieGeometryUnitStepOperations.smoothstepBetween(-0.25, 0.1, facing) *
    AutoMovieGeometryUnitStepOperations.smoothstepBetween(face.foreheadTop + 2, face.foreheadTop - 7, up) *
    AutoMovieGeometryUnitStepOperations.smoothstepBetween(face.menton - 2, face.menton + 7, up)
  );
}
