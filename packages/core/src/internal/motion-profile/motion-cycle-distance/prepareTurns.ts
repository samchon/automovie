import type { IAutoMovieSpeedProfile } from "@automovie/interface";

import { AutoMovieCoreKeyframeSearch } from "../../../math/optimization/AutoMovieCoreKeyframeSearch";
import type { IPhase as IMotionCycleDistancePhase } from "./IPhase";
import type { IPrepared as IMotionCycleDistancePrepared } from "./IPrepared";

/**
 * Read turns since the profile opened, by local seconds on its clock.
 */
export function prepareTurns({
  profile,
  phases: laid,
  total,
}: IMotionCycleDistancePrepared): (t: number) => number {
  const { start, end }: IAutoMovieSpeedProfile.IProfile = profile;
  if (laid.length === 0) return (): number => 0;
  const locate: (t: number) => number =
    AutoMovieCoreKeyframeSearch.prepareFirstAfter(
      laid.length - 1,
      (index: number): number => laid[index]!.end,
    );
  return (t: number): number => {
    if (t <= start) return 0;
    if (t >= end) return total;
    const index: number = locate(t);
    const found: IMotionCycleDistancePhase = laid[index]!;
    return found.before + found.turns(t - found.start);
  };
}
