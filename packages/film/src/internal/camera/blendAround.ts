import type {
  IAutoMovieResolvedCamera,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareBlendAround } from "./prepareBlendAround";

/**
 * Blend two camera poses around a region centre.
 *
 * Blends the unit direction from the centre to the camera along the shorter
 * great-circle arc, the logarithm of the distance, and the centre's place in
 * the picture, keeping roll from the spherical linear blend of the two
 * orientations. Returns null when either camera coincides with the centre, the
 * two directions from the centre are opposite, or the centre does not lie in
 * front of both cameras.
 *
 * @reference [Shoemake, "Animating Rotation with Quaternion Curves"](https://doi.org/10.1145/325334.325242):
 *   spherical linear interpolation of base camera roll
 * @reference [Rodrigues' rotation formula](https://en.wikipedia.org/wiki/Rodrigues%27_rotation_formula):
 *   great-circle rotation of the unit orbit direction
 */
export function blendAround(
  left: IAutoMovieResolvedCamera,
  right: IAutoMovieResolvedCamera,
  centre: IAutoMovieVector3,
  share: number,
): IAutoMovieResolvedCamera | null {
  const blend: ((ratio: number) => IAutoMovieResolvedCamera | null) | null =
    prepareBlendAround(left, right, centre);
  return blend ? blend(share) : null;
}
