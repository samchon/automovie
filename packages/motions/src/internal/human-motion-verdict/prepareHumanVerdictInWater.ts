import { AutoMovieEngineKeyframeSearch } from "@automovie/engine";
import type { IAutoMovieMotionHumanVerdicts } from "@automovie/interface";

import type { IHumanVerdictWatered } from "./IHumanVerdictWatered";
import type { IHumanVerdictWateredSpan } from "./IHumanVerdictWateredSpan";
import { humanVerdictSurface } from "./humanVerdictSurface";

/**
 * Whether an action carries a person in water at a film second: the action that
 * has taken the body over names its water in its params, as the surface's world
 * height (`IAutoMovieMotionHumanAquatic.IParams.water`) or as the water itself
 * (`IAutoMovieMotionHumanSwimImmersed.IParams.water`), so the water, not a
 * floor, bears the body.
 */
export function prepareHumanVerdictInWater(
  spans: readonly IAutoMovieMotionHumanVerdicts.ISegment[],
): (t: number) => boolean {
  const entered: readonly IHumanVerdictWateredSpan[] = spans.map(
    ({ entryTime, params }): IHumanVerdictWateredSpan => ({
      time: entryTime,
      present: humanVerdictSurface((params as IHumanVerdictWatered).water),
    }),
  );
  const after: (t: number) => number =
    AutoMovieEngineKeyframeSearch.prepareFirstAfter(
      entered.length,
      (index: number): number => entered[index]!.time,
    );
  return (t: number): boolean => entered[after(t) - 1]?.present ?? false;
}
