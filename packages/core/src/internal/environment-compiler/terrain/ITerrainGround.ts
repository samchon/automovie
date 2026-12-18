import type { IAutoMovieHeightRule } from "@automovie/interface";

import type { IGradedGround } from "../../graded-ground/IGradedGround";
import type { ITerrainArea } from "./ITerrainArea";
import type { ITerrainPlaced } from "./ITerrainPlaced";

/** The finished ground in the world with what lies on it. */
export interface ITerrainGround {
  /** Its height everywhere. */
  readonly rule: IAutoMovieHeightRule.IGraded;

  /** That rule prepared for any point. */
  readonly ground: IGradedGround;

  /** Where it has no ground: the holes, the open pads and the waters. */
  readonly cuts: readonly ITerrainPlaced[];

  /** The areas that keep plants off: the cuts, the pads and the paths. */
  readonly kept: readonly ITerrainArea["pieces"][];

  /** The regions in their stated order. */
  readonly regions: readonly ITerrainPlaced[];
}
