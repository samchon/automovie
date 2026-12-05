import type { IAutoMovieVector3 } from "@automovie/interface";

import { productGjkUpper } from "./productGjkUpper";
import { sumGjkUpper } from "./sumGjkUpper";

/** Read the directed upper endpoint of a binary64 vertex's projection. */
export function projectGjkUpper(
  x: number,
  y: number,
  z: number,
  direction: IAutoMovieVector3,
  px: number,
  py: number,
  pz: number,
): number {
  return sumGjkUpper(
    sumGjkUpper(
      productGjkUpper(x, direction.x, px),
      productGjkUpper(y, direction.y, py),
    ),
    productGjkUpper(z, direction.z, pz),
  );
}
