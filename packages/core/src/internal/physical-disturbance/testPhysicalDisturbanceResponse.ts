import type { AutoMovieCorePhysicalBalanceTypes } from "../../physics/dynamics/AutoMovieCorePhysicalBalanceTypes";
import type { AutoMovieCorePhysicalDisturbanceResponse } from "../../physics/dynamics/AutoMovieCorePhysicalDisturbanceResponse";
import { toPhysicalSupportSpanContactsLocal } from "../physical-support/toPhysicalSupportSpanContactsLocal";
import type { IPhysicalDisturbanceResponseTestFall } from "./IPhysicalDisturbanceResponseTestFall";
import { choosePhysicalDisturbanceResponse } from "./choosePhysicalDisturbanceResponse";
import { plantedPhysicalDisturbanceResponse } from "./plantedPhysicalDisturbanceResponse";

export function testPhysicalDisturbanceResponse(
  scope: AutoMovieCorePhysicalDisturbanceResponse.IResponse,
): AutoMovieCorePhysicalDisturbanceResponse.IResponse {
  if (scope.mode === "single") return scope;
  const feet: AutoMovieCorePhysicalBalanceTypes.IPrepareDisturbanceSpanFoot[] =
    plantedPhysicalDisturbanceResponse(scope);
  const fall: IPhysicalDisturbanceResponseTestFall = scope.doubleSupport({
    state: scope.recovery,
    capture: toPhysicalSupportSpanContactsLocal(scope.state.xi),
    desired: toPhysicalSupportSpanContactsLocal(
      scope.motion.at(scope.t).position,
    ),
    support: scope.support.polygon,
    inside: scope.support.inside,
    feet: scope.support.centers,
  });
  if (fall.swing === undefined)
    return {
      ...scope,
      recovery: fall.state,
      outside: undefined,
      trigger: undefined,
    };
  const outside: number = scope.outside ?? scope.t;
  const fallen: AutoMovieCorePhysicalDisturbanceResponse.IResponse = {
    ...scope,
    recovery: fall.state,
    outside,
  };
  return {
    ...fallen,
    trigger: {
      time: Math.max(scope.t, outside + scope.reaction),
      swing:
        scope.contacts[scope.contacts.length - 1]!.feet[
          choosePhysicalDisturbanceResponse(fallen, feet)
        ]!,
    },
  };
}
