import type { IHumanFaceLandmarks } from "./IHumanFaceLandmarks";

/**
 * Arc across the face of a rest point about the unwrapping axis, millimetres,
 * positive on the wearer's right. The second coordinate is the height.
 *
 * @reference UMA at ec4f46de402122ff0f99d7c590dcf7082ccda016 (MIT),
 *   Core/Editor/Scripts/Wrinkles/UMAWrinkleProceduralGenerator.cs, `Unwrap`,
 *   ported; https://github.com/umasteeringgroup/UMA
 */
export function unwrapHumanFacePoint(
  face: Pick<IHumanFaceLandmarks, "axis" | "radius">,
  x: number,
  z: number,
): number {
  return 1000 * face.radius * Math.atan2(z, x - face.axis);
}
