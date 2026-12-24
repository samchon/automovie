import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type {
  IAutoMovieModelProducts,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Read the level direction to the left of a fitted skin from its hips.
 *
 * A performer faces +Z with its left along +X. A skin may face any way.
 */
export function garmentWearerLeft(
  { leftUpperLeg, rightUpperLeg }: IAutoMovieModelProducts["wearer"]["joints"],
): IAutoMovieVector3 {
  return leftUpperLeg && rightUpperLeg
    ? V.normalize(V.horizontal(V.subtract(leftUpperLeg, rightUpperLeg)))
    : { x: 1, y: 0, z: 0 };
}
