import { type IAutoMovieEnvironmentModule } from "@automovie/interface";

import { createBedroomKit } from "./createBedroomKit";

import { AutoMovieArchetypeEnvironmentFurnishing } from "../../environments/AutoMovieArchetypeEnvironmentFurnishing";

export function bedroomKitEnvironmentFurnishingArchetype(
  params: AutoMovieArchetypeEnvironmentFurnishing.IBedroomKitParams,
): IAutoMovieEnvironmentModule {
  return createBedroomKit(
    params,
    AutoMovieArchetypeEnvironmentFurnishing.AUTO_MOVIE_ENVIRONMENT_FURNISHING_BEDROOM_CHEST_GAP,
  );
}
