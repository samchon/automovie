import type { AutoMovieVector2Tuple } from "@automovie/interface";

import type { IReaches } from "./IReaches";
import { positive } from "./positive";

export function extreme(point: AutoMovieVector2Tuple, kind: "u" | "v", centre: AutoMovieVector2Tuple, from: IReaches, to: IReaches): AutoMovieVector2Tuple {
  for (const reaches of [from, to]) for (const name of ["front", "back", "lateral", "medial"] as const) positive("the " + name + " reach", reaches[name]);
  const [du, dv]: [number, number] = [
    point[0] - centre[0],
    point[1] - centre[1],
  ];
  const along: number = du >= 0 ? to.front / from.front : to.back / from.back;
  const across: number = dv >= 0
    ? to.lateral / from.lateral
    : to.medial / from.medial;
  const meanAlong: number = (to.front / from.front + to.back / from.back) / 2;
  const meanAcross: number = (to.lateral / from.lateral + to.medial / from.medial) / 2;
  return kind === "u"
    ? [centre[0] + du * along, centre[1] + dv * meanAcross]
    : [centre[0] + du * meanAlong, centre[1] + dv * across];
}
