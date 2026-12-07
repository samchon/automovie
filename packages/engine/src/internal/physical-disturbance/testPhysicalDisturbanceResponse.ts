import type { AutoMovieEnginePhysicalBalanceTypes } from "../../physics/AutoMovieEnginePhysicalBalanceTypes";
import type { AutoMovieEnginePhysicalDisturbanceResponse } from "../../physics/AutoMovieEnginePhysicalDisturbanceResponse";
import { toPhysicalSupportSpanContactsLocal } from "../physical-support/toPhysicalSupportSpanContactsLocal";
import type { IPhysicalDisturbanceResponseTestFall } from "./IPhysicalDisturbanceResponseTestFall";
import { choosePhysicalDisturbanceResponse } from "./choosePhysicalDisturbanceResponse";
import { plantedPhysicalDisturbanceResponse } from "./plantedPhysicalDisturbanceResponse";

export function testPhysicalDisturbanceResponse(scope: AutoMovieEnginePhysicalDisturbanceResponse.IResponse): AutoMovieEnginePhysicalDisturbanceResponse.IResponse {
  if (scope.mode === "single") return scope;
  const feet: AutoMovieEnginePhysicalBalanceTypes.IPrepareDisturbanceSpanFoot[] =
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
  const fallen: AutoMovieEnginePhysicalDisturbanceResponse.IResponse = {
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
