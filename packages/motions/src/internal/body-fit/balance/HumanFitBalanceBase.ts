import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IHumanFitBalanceBaseCorner } from "./IHumanFitBalanceBaseCorner";
import type { IHumanFitBalanceBasePlanes } from "./IHumanFitBalanceBasePlanes";
import type { IOfResult } from "./human-fit-balance-base/IOfResult";
import { vertices } from "./human-fit-balance-base/vertices";
import { halfPlanes } from "./human-fit-balance-base/halfPlanes";

/**
 * The hull of floor points and its half-planes.
 * Parameter points: The bearing points, world metres; their heights are not read.
 * Returns: The hull's corners, each with the index of the point it is, in hull
 * order, and the half-planes over them.
 */
export function HumanFitBalanceBase(
  points: readonly IAutoMovieVector3[],
): IHumanFitBalanceBasePlanes & IOfResult {
  const corners: IHumanFitBalanceBaseCorner[] =
    vertices(
      points.map(
        (p: IAutoMovieVector3, i: number): IHumanFitBalanceBaseCorner => ({
          x: p.x,
          z: p.z,
          i,
        }),
      ),
    );
  return { ...halfPlanes(corners), corners };
}
