import type {
  IAutoMovieMaterialWear,
  IAutoMovieVector3,
} from "@automovie/interface";

import { smoothstep } from "../unit-step/smoothstep";
import { WEAR_NOISE } from "./WEAR_NOISE";
import { proceduralFractal } from "./proceduralFractal";

/**
 * Weight of one wear layer at a point of the surface at rest, as the shader
 * draws it.
 *
 * @param measure For a layer on edges the metres to the nearest one of its sign,
 *   and for a facing one the cosine between the normal and its direction.
 */
export function wearWeight(
  layer: IAutoMovieMaterialWear.ILayer,
  measure: number,
  seed: number,
  point: IAutoMovieVector3,
): number {
  const { amount, at, width }: IAutoMovieMaterialWear.ILayer = layer;
  if (amount === 0) return 0;
  function reach(share: number): number {
    if (share >= 1) return 1;
    if (share <= 0) return 0;
    if (amount === 1) return smoothstep(share);
    return smoothstep(Math.max(0, 1 - (1 - share) / amount));
  }
  // Divide by coverage first. width * amount could vanish, and subtracting
  // either the distance fraction or the coverage from one can erase it.
  const weight: number =
    at === "everywhere"
      ? 1
      : at === "facing"
        ? reach(measure)
        : smoothstep(Math.max(0, 1 - Math.max(0, measure) / amount / width));
  if (weight === 0) return 0;
  const noise: number =
    0.5 +
    0.5 *
      proceduralFractal(
        seed,
        layer.noise ?? WEAR_NOISE,
        point.x / width,
        point.y / width,
        point.z / width,
      );
  return at === "everywhere" ? reach(noise) : weight * noise;
}
