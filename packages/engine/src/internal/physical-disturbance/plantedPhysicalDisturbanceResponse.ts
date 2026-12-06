import type { AutoMovieEnginePhysicalBalanceTypes } from "../../physics/AutoMovieEnginePhysicalBalanceTypes";
import type { AutoMovieEnginePhysicalDisturbanceResponse } from "../../physics/AutoMovieEnginePhysicalDisturbanceResponse";

export function plantedPhysicalDisturbanceResponse(
  scope: AutoMovieEnginePhysicalDisturbanceResponse.IResponse,
): AutoMovieEnginePhysicalBalanceTypes.IPrepareDisturbanceSpanFoot[] {
  return scope.contacts[scope.contacts.length - 1]!.feet.map(
    (
      index: number,
    ): AutoMovieEnginePhysicalBalanceTypes.IPrepareDisturbanceSpanFoot =>
      scope.placed[index]!,
  );
}
