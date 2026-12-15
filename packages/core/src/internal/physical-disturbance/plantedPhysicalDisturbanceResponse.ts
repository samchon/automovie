import type { AutoMovieCorePhysicalBalanceTypes } from "../../physics/dynamics/AutoMovieCorePhysicalBalanceTypes";
import type { AutoMovieCorePhysicalDisturbanceResponse } from "../../physics/dynamics/AutoMovieCorePhysicalDisturbanceResponse";

export function plantedPhysicalDisturbanceResponse(
  scope: AutoMovieCorePhysicalDisturbanceResponse.IResponse,
): AutoMovieCorePhysicalBalanceTypes.IPrepareDisturbanceSpanFoot[] {
  return scope.contacts[scope.contacts.length - 1]!.feet.map(
    (
      index: number,
    ): AutoMovieCorePhysicalBalanceTypes.IPrepareDisturbanceSpanFoot =>
      scope.placed[index]!,
  );
}
