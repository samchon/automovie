import { type IAutoMovieEnvironmentModule } from "@automovie/interface";

import { createLivingRoomKit } from "./createLivingRoomKit";

import { AutoMovieArchetypeEnvironmentFurnishing } from "../../environments/AutoMovieArchetypeEnvironmentFurnishing";

/**
 * Furnish a living room: a sofa centred on the `-z` wall, a coffee table facing
 * it, two armchairs facing the sofa across the table and a bookcase centred on
 * the `-x` wall.
 */
export function livingRoomKitEnvironmentFurnishingArchetype(
  params: AutoMovieArchetypeEnvironmentFurnishing.ILivingRoomKitParams,
): IAutoMovieEnvironmentModule {
  return createLivingRoomKit(
    params,
    AutoMovieArchetypeEnvironmentFurnishing.AUTO_MOVIE_ENVIRONMENT_FURNISHING_LIVING_ROOM_TABLE_GAP,
  );
}
