import "../../../generation/AutoMovieHumanF1NativeSites";

import type { ISize } from "./ISize";

export function same(a: ISize, b: ISize): boolean {
  return a.depth === b.depth && a.breadth === b.breadth;
}
