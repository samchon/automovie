import type { IAutoMovieEnvironmentPlanting } from "@automovie/interface";
import type { ITerrainPlanned } from "./ITerrainPlanned";
import type { ITerrainArea } from "./ITerrainArea";
import type { ITerrainSpecies } from "./ITerrainSpecies";

/** A planting with its area and its models. */
export interface ITerrainPlanting extends ITerrainPlanned<
  IAutoMovieEnvironmentPlanting,
  ITerrainArea | null
> {
  /** Its species in their stated order. */
  readonly species: readonly ITerrainSpecies[];

  /** Least distance between two stems, the stated one or the widest trunk. */
  readonly spacing: number;
}
