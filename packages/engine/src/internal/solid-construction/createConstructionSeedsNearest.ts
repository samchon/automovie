import type {
  AutoMovieVector3Tuple,
  IAutoMovieSolidSurface,
} from "@automovie/interface";

import { AutoMovieEngineSolidDomain } from "../../geometry/AutoMovieEngineSolidDomain";
import { AutoMovieEngineSolidVector } from "../../geometry/AutoMovieEngineSolidVector";
import { CONSTRUCTION_SEEDS_GRID } from "./CONSTRUCTION_SEEDS_GRID";

/** Find the coarse grid chart point nearest a world point. */
export function createConstructionSeedsNearest(
  surface: IAutoMovieSolidSurface,
  p: Readonly<AutoMovieVector3Tuple>,
): [number, number] {
  const [u0, u1]: [number, number] = surface.domain ?? [0, 1];
  const period: number = surface.period ?? 1;
  let best: [number, number] = [u0, 0];
  let distance: number = Infinity;
  for (let i: number = 0; i <= CONSTRUCTION_SEEDS_GRID[0]; i++)
    for (let j: number = 0; j < CONSTRUCTION_SEEDS_GRID[1]; j++) {
      const u: number = u0 + ((u1 - u0) * i) / CONSTRUCTION_SEEDS_GRID[0];
      const v: number = (period * j) / CONSTRUCTION_SEEDS_GRID[1];
      const at: IAutoMovieSolidSurface.IJet | null =
        AutoMovieEngineSolidDomain.jet(surface, u, v).value;
      if (at === null) continue;
      const d: number = AutoMovieEngineSolidVector.norm(
        AutoMovieEngineSolidVector.sub(at.p, p),
      );
      if (d < distance) {
        distance = d;
        best = [u, v];
      }
    }
  return best;
}
