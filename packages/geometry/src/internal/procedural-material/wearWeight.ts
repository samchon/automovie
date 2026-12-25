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
  const noise: number =
    0.5 +
    0.5 *
      proceduralFractal(
        seed,
        layer.noise ?? WEAR_NOISE,
        point.x / layer.width,
        point.y / layer.width,
        point.z / layer.width,
      );
  function reach(share: number): number {
    const low: number = 1 - layer.amount;
    return smoothstep(Math.max(0, Math.min(1, (share - low) / (1 - low))));
  }
  if (layer.at === "everywhere") return reach(noise);
  return reach(layer.at === "facing" ? measure : 1 - measure / layer.width) *
    noise;
}
