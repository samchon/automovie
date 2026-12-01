import {
  AutoMovieEngineMath,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRandom,
  AutoMovieEngineSpace,
  AutoMovieEngineValidation,
} from "@automovie/engine";
import type {
  IAutoMovieEnvironmentContribution,
  IAutoMovieEnvironmentModule,
  IAutoMovieFootprint,
  IAutoMovieHeightRule,
  IAutoMovieSpace,
  IAutoMovieSurface,
  IAutoMovieTerrainRecipe,
  IAutoMovieTerrainRecipeReliefNoise,
  IAutoMovieTransform,
  IAutoMovieValidation,
  IAutoMovieValidationFailure,
  IAutoMovieVector3,
  IAutoMovieWorldRoute,
  IAutoMovieWorldSurface,
} from "@automovie/interface";

import { admitTerrainRoute } from "../admitTerrainRoute";
import { bakeTerrainHeight } from "../bakeTerrainHeight";
import { prepareTerrainGrades } from "../prepareTerrainGrades";
import { terrainTrees } from "../terrainTrees";
import { terrainWoods } from "../terrainWoods";

/** Named shapes of `ITerrainBase`. */
namespace ITerrainBase {
  export interface ISamplePoint {
    x: number;
    z: number;
  }
}
