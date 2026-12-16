import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanNailPlate,
} from "@automovie/interface";

import type { IHumanNailPlateParams } from "../../limbs/nails/IHumanNailPlateParams";
import { humanNailPlateAcross } from "./humanNailPlateAcross";
import { humanNailPlateSize } from "./humanNailPlateSize";

/**
 * A point of the plate.
 *
 * @param input The plate's inputs.
 * @param u Along the plate, 0 at the root and 1 at the free edge.
 * @param v Across it, -1 to 1.
 */
export function humanNailPlatePoint(
  input: IAutoMovieHumanNailPlate.IInput,
  u: number,
  v: number,
  params?: IHumanNailPlateParams,
): AutoMovieVector3Tuple {
  const s: IAutoMovieHumanNailPlate.ISize = humanNailPlateSize(input, params);
  const e: [number, number, number] = humanNailPlateAcross(input);
  const rise: number = s.sag * (1 - v * v) + s.lift * u * u;
  return [0, 1, 2].map(
    (k: number): number =>
      input.origin[k]! +
      s.length * u * input.along[k]! +
      (s.width / 2) * v * e[k]! +
      rise * input.normal[k]!,
  ) as [number, number, number];
}
