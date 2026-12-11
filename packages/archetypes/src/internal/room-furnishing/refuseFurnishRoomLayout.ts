import type { IAutoMovieArchetypeError, IAutoMovieResult } from "@automovie/interface";

import { refuseArchetypeOperation } from "../seeded-parameters/refuseArchetypeOperation";
import type { IPreparedFurnishRoomLayout } from "./IPreparedFurnishRoomLayout";

/** Address the precomputed room finding at its placed module's id. */
export function refuseFurnishRoomLayout(
  id: string,
  refusal: NonNullable<IPreparedFurnishRoomLayout["refusal"]>,
): IAutoMovieResult.IFailure<null, IAutoMovieArchetypeError> {
  return refuseArchetypeOperation({
    ...refusal,
    archetype: id,
    reason: refusal.axis === "room" ? `${id} ${refusal.reason}` : refusal.reason,
  });
}
