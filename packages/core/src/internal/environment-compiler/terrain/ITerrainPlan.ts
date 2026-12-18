import type { IAutoMovieEnvironmentArea, IAutoMovieEnvironmentPad, IAutoMovieEnvironmentPath, IAutoMovieEnvironmentRegion, IAutoMovieEnvironmentTerrain, IAutoMovieEnvironmentWater } from "@automovie/interface";

import type { ITerrainArea } from "./ITerrainArea";
import type { ITerrainPlanned } from "./ITerrainPlanned";
import type { ITerrainPlanting } from "./ITerrainPlanting";

/** An admitted terrain, with its stated areas in its own frame. */
export interface ITerrainPlan {
  /** What the author states. */
  readonly content: IAutoMovieEnvironmentTerrain;

  /** The pads; one under an entry has no area of its own. */
  readonly pads: readonly ITerrainPlanned<
    IAutoMovieEnvironmentPad,
    ITerrainArea | null
  >[];

  /** The paths. */
  readonly paths: readonly IAutoMovieEnvironmentPath[];

  /** The waters. */
  readonly waters: readonly ITerrainPlanned<IAutoMovieEnvironmentWater>[];

  /** The regions. */
  readonly regions: readonly ITerrainPlanned<IAutoMovieEnvironmentRegion>[];

  /** The holes. */
  readonly holes: readonly ITerrainPlanned<IAutoMovieEnvironmentArea>[];

  /** The plantings; one over a disk has no area. */
  readonly plantings: readonly ITerrainPlanting[];
}
