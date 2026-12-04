import type { IAutoMovieHumanConicLoft } from "@automovie/interface";
import { prepareHumanProbeWall } from "../../conic/AutoMovieHumanEmptyProbeWalls";
import type { IHumanProbeWall } from "../../conic/AutoMovieHumanEmptyProbeWalls";

import type { IProbe } from "./IProbe";
import { betweenWalls } from "./betweenWalls";

export function between(
  name: string,
  a: IAutoMovieHumanConicLoft.IFamily,
  b: IAutoMovieHumanConicLoft.IFamily,
): IProbe {
  const first: IHumanProbeWall =
    prepareHumanProbeWall(a);
  return betweenWalls(
    name,
    first,
    a === b ? first : prepareHumanProbeWall(b),
  );
}
