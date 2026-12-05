import { type IAutoMovieEnvironmentModule } from "@automovie/interface";

import { createBedroomKit } from "./createBedroomKit";

import { AutoMovieArchetypeEnvironmentFurnishing } from "../../environments/AutoMovieArchetypeEnvironmentFurnishing";

/**
 * Furnish a bedroom: a bed with its head centred on the `-z` wall, and a
 * wardrobe and a chest on the `+z` wall facing the bed's foot.
 */
export function bedroomKitEnvironmentFurnishingArchetype(
  params: AutoMovieArchetypeEnvironmentFurnishing.IBedroomKitParams,
): IAutoMovieEnvironmentModule {
  return createBedroomKit(
    params,
    AutoMovieArchetypeEnvironmentFurnishing.AUTO_MOVIE_ENVIRONMENT_FURNISHING_BEDROOM_CHEST_GAP,
  );
}
