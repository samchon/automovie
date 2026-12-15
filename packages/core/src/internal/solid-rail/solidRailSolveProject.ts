import type {
  AutoMovieVector3Tuple,
  IAutoMovieSolidSurface,
} from "@automovie/interface";

import { AutoMovieCoreSolidVector } from "../../geometry/solid/AutoMovieCoreSolidVector";

export function solidRailSolveProject(
  j: Pick<IAutoMovieSolidSurface.IJet, "u" | "v">,
  world: Readonly<AutoMovieVector3Tuple>,
): [number, number] | null {
  const d: [number, number] | null = AutoMovieCoreSolidVector.solve2(
    AutoMovieCoreSolidVector.dot(j.u, j.u),
    AutoMovieCoreSolidVector.dot(j.u, j.v),
    AutoMovieCoreSolidVector.dot(j.u, j.v),
    AutoMovieCoreSolidVector.dot(j.v, j.v),
    [
      AutoMovieCoreSolidVector.dot(j.u, world),
      AutoMovieCoreSolidVector.dot(j.v, world),
    ],
  );
  if (d === null) return null;
  const speed: number = AutoMovieCoreSolidVector.norm(
    AutoMovieCoreSolidVector.combine([
      [d[0], j.u],
      [d[1], j.v],
    ]),
  );
  return speed > 0 ? [d[0] / speed, d[1] / speed] : null;
}
