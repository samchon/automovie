import type { IHumanFaceLandmarks } from "./IHumanFaceLandmarks";
import { smoothHumanRelief } from "./smoothHumanRelief";

/**
 * How much of a rest surface point belongs to the bare face, in `[0, 1]`.
 *
 * UMA's `Masks` fades every facial zone by how far the surface faces forward,
 * and `ForeheadMask` fades the forehead into its top. The chin's lowest point
 * takes the forehead's fade downward, since UMA gives the neck no zone.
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
    smoothHumanRelief(-0.25, 0.1, facing) *
    smoothHumanRelief(face.foreheadTop + 2, face.foreheadTop - 7, up) *
    smoothHumanRelief(face.menton - 2, face.menton + 7, up)
  );
}
