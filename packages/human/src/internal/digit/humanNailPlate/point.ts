import type { AutoMovieVector3Tuple, IAutoMovieHumanNailPlate } from "@automovie/interface";

import { size } from "./size";
import { across } from "./across";

export function point(
  input: IAutoMovieHumanNailPlate.IInput,
  u: number,
  v: number,
): AutoMovieVector3Tuple {
  const s: IAutoMovieHumanNailPlate.ISize = size(input);
  const e: [number, number, number] = across(input);
  const rise: number = s.sag * (1 - v * v) + s.lift * u * u;
  return [0, 1, 2].map(
    (k: number): number =>
      input.origin[k]! +
      s.length * u * input.along[k]! +
      (s.width / 2) * v * e[k]! +
      rise * input.normal[k]!,
  ) as [number, number, number];
}
