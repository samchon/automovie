import type {
  AutoMovieVector3Tuple,
  IAutoMovieSolidSurface,
} from "@automovie/interface";

import { AutoMovieEngineSolidVector } from "../../geometry/AutoMovieEngineSolidVector";

export function solidRailSolveProject(
  j: IAutoMovieSolidSurface.IJet,
  world: Readonly<AutoMovieVector3Tuple>,
): [number, number] | null {
  const d: [number, number] | null = AutoMovieEngineSolidVector.solve2(
    AutoMovieEngineSolidVector.dot(j.u, j.u),
    AutoMovieEngineSolidVector.dot(j.u, j.v),
    AutoMovieEngineSolidVector.dot(j.u, j.v),
    AutoMovieEngineSolidVector.dot(j.v, j.v),
    [
      AutoMovieEngineSolidVector.dot(j.u, world),
      AutoMovieEngineSolidVector.dot(j.v, world),
    ],
  );
  if (d === null) return null;
  const speed: number = AutoMovieEngineSolidVector.norm(
    AutoMovieEngineSolidVector.combine([
      [d[0], j.u],
      [d[1], j.v],
    ]),
  );
  return speed > 0 ? [d[0] / speed, d[1] / speed] : null;
}
