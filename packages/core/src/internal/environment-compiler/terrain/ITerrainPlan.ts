import type {
  IAutoMovieEnvironmentArea,
  IAutoMovieEnvironmentPad,
  IAutoMovieEnvironmentPath,
  IAutoMovieEnvironmentPlanting,
  IAutoMovieEnvironmentRegion,
  IAutoMovieEnvironmentSpecies,
  IAutoMovieEnvironmentTerrain,
  IAutoMovieEnvironmentWater,
  IAutoMovieModel,
} from "@automovie/interface";

import type { ITerrainArea } from "./ITerrainArea";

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

/** A statement with its area. */
export interface ITerrainPlanned<Source, Area = ITerrainArea> {
  /** What the author states. */
  readonly source: Source;

  /** Its area. */
  readonly area: Area;
}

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

/** A species with its model. */
export interface ITerrainSpecies {
  /** What the author states. */
  readonly source: IAutoMovieEnvironmentSpecies;

  /** Its model at rest. */
  readonly model: IAutoMovieModel;

  /** Each plant's height over the model's, or `undefined` for the model's. */
  readonly height: IAutoMovieEnvironmentSpecies.IRange | undefined;

  /** Each plant's width over the model's, or `undefined` for the model's. */
  readonly width: IAutoMovieEnvironmentSpecies.IRange | undefined;
}
