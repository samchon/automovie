import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { AutoMovieGeometrySolidVector } from "../../geometry/solid/AutoMovieGeometrySolidVector";
import type { IAutoMovieSolidSurface } from "../../geometry/solid/IAutoMovieSolidSurface";

export function solidRailSolveProject(
  j: Pick<IAutoMovieSolidSurface.IJet, "u" | "v">,
  world: Readonly<AutoMovieVector3Tuple>,
): [number, number] | null {
  const d: [number, number] | null = AutoMovieGeometrySolidVector.solve2(
    AutoMovieGeometrySolidVector.dot(j.u, j.u),
    AutoMovieGeometrySolidVector.dot(j.u, j.v),
    AutoMovieGeometrySolidVector.dot(j.u, j.v),
    AutoMovieGeometrySolidVector.dot(j.v, j.v),
    [
      AutoMovieGeometrySolidVector.dot(j.u, world),
      AutoMovieGeometrySolidVector.dot(j.v, world),
    ],
  );
  if (d === null) return null;
  const speed: number = AutoMovieGeometrySolidVector.norm(
    AutoMovieGeometrySolidVector.combine([
      [d[0], j.u],
      [d[1], j.v],
    ]),
  );
  return speed > 0 ? [d[0] / speed, d[1] / speed] : null;
}
