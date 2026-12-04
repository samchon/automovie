import type { AutoMovieHumanNativeSiteReaches } from "../../../generation/AutoMovieHumanNativeSiteReaches";

import type { IReaches } from "./IReaches";
import { positive } from "./positive";

type IShares = AutoMovieHumanNativeSiteReaches.IShares;

export function split(depth: number, breadth: number, shares: IShares): IReaches {
  positive("the depth", depth);
  positive("the breadth", breadth);
  for (const share of [shares.front, shares.lateral]) if (share <= 0 || share >= 1) throw new Error("site reaches: a share must lie inside (0, 1)");
  return {
    front: depth * shares.front,
    back: depth * (1 - shares.front),
    lateral: breadth * shares.lateral,
    medial: breadth * (1 - shares.lateral),
  };
}
