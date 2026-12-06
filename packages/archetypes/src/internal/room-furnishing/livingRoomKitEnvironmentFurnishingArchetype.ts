import { type IAutoMovieEnvironmentModule } from "@automovie/interface";

import type { AutoMovieArchetypeEnvironmentFurnishing } from "../../environments/AutoMovieArchetypeEnvironmentFurnishing";
import { createLivingRoomKit } from "./createLivingRoomKit";
import { LIVING_ROOM_TABLE_GAP } from "./LIVING_ROOM_TABLE_GAP";

/**
 * Furnish a living room: a sofa centred on the `-z` wall, a coffee table facing
 * it, two armchairs facing the sofa across the table and a bookcase centred on
 * the `-x` wall.
 */
export function livingRoomKitEnvironmentFurnishingArchetype(
  params: AutoMovieArchetypeEnvironmentFurnishing.ILivingRoomKitParams,
): IAutoMovieEnvironmentModule {
  return createLivingRoomKit(params, LIVING_ROOM_TABLE_GAP);
}
