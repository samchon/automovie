import { type IAutoMovieEnvironmentModule } from "@automovie/interface";

import { createLivingRoomKit } from "./createLivingRoomKit";

import { AutoMovieArchetypeEnvironmentFurnishing } from "../../environments/AutoMovieArchetypeEnvironmentFurnishing";

export function livingRoomKitEnvironmentFurnishingArchetype(
  params: AutoMovieArchetypeEnvironmentFurnishing.ILivingRoomKitParams,
): IAutoMovieEnvironmentModule {
  return createLivingRoomKit(
    params,
    AutoMovieArchetypeEnvironmentFurnishing.AUTO_MOVIE_ENVIRONMENT_FURNISHING_LIVING_ROOM_TABLE_GAP,
  );
}
