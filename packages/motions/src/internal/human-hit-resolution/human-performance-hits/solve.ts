import { AutoMovieEngineText } from "@automovie/engine";
import type { IAutoMovieInteractionEvent } from "@automovie/interface";

import type { ITargetReaders as IHumanPerformanceHitsTargetReaders } from "./ITargetReaders";
import { prepareTargets as humanPerformanceHitsPrepareTargets } from "./prepareTargets";
import { melee as humanPerformanceHitsMelee } from "./melee";
import { blasts as humanPerformanceHitsBlasts } from "./blasts";
import { flights as humanPerformanceHitsFlights } from "./flights";
import type { IHumanPerformanceState } from "../../performance-state/IHumanPerformanceState";

/**
 * Every hit of the performance as it is placed now, in time order with ties
 * by event id: what the performance prepares once every action, stop and
 * flight is resolved (`IAutoMovieMotionHumanPerformanceState.hits`).
 * Parameter self: The placed performance.
 * Returns: The hits.
 */
export function solve(
  self: IHumanPerformanceState,
): IAutoMovieInteractionEvent[] {
  const targets: IHumanPerformanceHitsTargetReaders = humanPerformanceHitsPrepareTargets(self);
  return [
    ...humanPerformanceHitsMelee(self, targets),
    ...humanPerformanceHitsBlasts(self, targets),
    ...humanPerformanceHitsFlights(self, targets),
  ].sort(
    (a: IAutoMovieInteractionEvent, b: IAutoMovieInteractionEvent): number =>
      a.time - b.time || AutoMovieEngineText.compareCodeUnits(a.id, b.id),
  );
}
