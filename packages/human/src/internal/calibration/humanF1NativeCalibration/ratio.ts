import type { AutoMovieVector2Tuple } from "@automovie/interface";
import "../../../generation/AutoMovieHumanF1NativeSites";

import type { ISize } from "./ISize";

export function ratio(a: ISize, b: ISize): AutoMovieVector2Tuple {
  return [a.depth / b.depth, a.breadth / b.breadth];
}
