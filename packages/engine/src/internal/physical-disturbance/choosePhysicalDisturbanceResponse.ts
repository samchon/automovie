import type { AutoMovieEnginePhysicalBalanceTypes } from "../../physics/AutoMovieEnginePhysicalBalanceTypes";
import type { AutoMovieEnginePhysicalDisturbanceResponse } from "../../physics/AutoMovieEnginePhysicalDisturbanceResponse";
import type { AutoMovieEnginePhysicalIcpPlannerTools } from "../../physics/AutoMovieEnginePhysicalIcpPlannerTools";
import { toPhysicalSupportSpanContactsWorld } from "../physical-support/toPhysicalSupportSpanContactsWorld";
import type { IPhysicalDisturbanceResponseChooseRankedItem } from "./IPhysicalDisturbanceResponseChooseRankedItem";
import { attemptPhysicalDisturbanceResponse } from "./attemptPhysicalDisturbanceResponse";

export function choosePhysicalDisturbanceResponse(
  scope: AutoMovieEnginePhysicalDisturbanceResponse.IResponse,
  feet: readonly AutoMovieEnginePhysicalBalanceTypes.IPrepareDisturbanceSpanFoot[],
): number {
  const ranked: IPhysicalDisturbanceResponseChooseRankedItem[] = feet
    .map(
      (
        foot: AutoMovieEnginePhysicalBalanceTypes.IPrepareDisturbanceSpanFoot,
        index: number,
      ) => {
        const at: AutoMovieEnginePhysicalIcpPlannerTools.IFloor = toPhysicalSupportSpanContactsWorld(scope.support.centers[index]!);
        return {
          foot,
          index,
          distance: Math.hypot(
            scope.state.xi.x - at.x,
            scope.state.xi.z - at.z,
          ),
        };
      },
    )
    .sort((a, b): number => b.distance - a.distance || b.index - a.index);
  const trials = ranked.map(({ foot, index }) => ({
    index,
    ...attemptPhysicalDisturbanceResponse(
      scope,
      feet.filter((_, other: number): boolean => other !== index),
      foot,
    ),
  }));
  const chosen: (typeof trials)[number] | undefined =
    trials.find((trial): boolean => trial.holds) ??
    trials.find((trial): boolean => trial.capturable) ??
    trials[0];
  if (chosen === undefined) throw new Error("No planted limb to swing.");
  return chosen.index;
}
