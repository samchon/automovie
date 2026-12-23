import type {
  IAutoMovieMaterialWear,
  IAutoMovieVector3,
} from "@automovie/interface";

import { smoothstep } from "../unit-step/smoothstep";
import { WEAR_NOISE } from "./WEAR_NOISE";
import { proceduralFractal } from "./proceduralFractal";

export function wearWeight(
  layer: IAutoMovieMaterialWear.ILayer,
  distance: number,
  seed: number,
  point: IAutoMovieVector3,
): number {
  const band: number = Math.max(0, Math.min(1, 1 - distance / layer.width));
  const low: number = 1 - layer.amount;
  const t: number = Math.max(0, Math.min(1, (band - low) / (1 - low)));
  const noise: number =
    0.5 +
    0.5 *
      proceduralFractal(
        seed,
        WEAR_NOISE,
        point.x / layer.width,
        point.y / layer.width,
        point.z / layer.width,
      );
  return smoothstep(t) * noise;
}
