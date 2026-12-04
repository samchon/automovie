import type { IAutoMovieConstructionParallelAxis } from "@automovie/interface";
import { AutoMovieEngineViewOutline } from "../../../geometry/AutoMovieEngineViewOutline";

/*
 * Copy one source declaration without converting its metre units.
 *
 * Copies every coordinate knot list, parameter record and basis to isolate
 * retained metadata and returned declarations from caller mutation. No
 * numeric input is fitted, sampled or replaced. O(n) copying in coordinate
 * knot count produces fresh caller-owned curves and fixed-size basis records;
 * it cannot alias an earlier mutable ownership copy.
 */
export function copy(
  declaration: IAutoMovieConstructionParallelAxis,
): IAutoMovieConstructionParallelAxis {
  return {
    type: "parallel",
    origin: {
      x: AutoMovieEngineViewOutline.scale(declaration.origin.x, 1, 1),
      y: AutoMovieEngineViewOutline.scale(declaration.origin.y, 1, 1),
      z: AutoMovieEngineViewOutline.scale(declaration.origin.z, 1, 1),
    },
    u: { ...declaration.u },
    v: { ...declaration.v },
  };
}
