import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { AutoMovieKinematicsPathTiming } from "../../services/AutoMovieKinematicsPathTiming";
import type { ITimingLaw } from "./ITimingLaw";
import type { ITimingPieces } from "./ITimingPieces";
import type { ITimingReach } from "./ITimingReach";
import type { ITimingRun } from "./ITimingRun";
import type { ITimingTrack } from "./ITimingTrack";
import { SPEED_ROUNDING } from "./SPEED_ROUNDING";
import { leastLaw } from "./leastLaw";
import { limitedSpans } from "./limitedSpans";
import { refusePath } from "./refusePath";
import { sayLimit } from "./sayLimit";
import { scaleSeconds } from "./scaleSeconds";
import { worstReach } from "./worstReach";

/**
 * A pace that a law gives, with the least duration at which it keeps all limits.
 *
 * From rest to rest one course at one duration tells it, because time only scales. With
 * a speed at an end the course changes with the duration, and the least one is searched.
 */
export function lawRun(
  along: readonly AutoMovieKinematicsPathTiming.ITrack[],
  tracks: readonly ITimingTrack[],
  law: ITimingLaw,
): IAutoMovieStagingResult<ITimingRun> {
  const reach = (duration: number): ITimingReach | null => worstReach(law.draw(duration), tracks);
  const unit: number = Math.min(law.most ?? Infinity, Math.max(1, law.least));
  const first: ITimingReach | null = reach(unit);
  const guess: number = first === null ? 0 : unit * scaleSeconds(first);
  const least: number | null = law.scales || first === null ? Math.max(law.least, guess) : leastLaw(law, reach, guess);
  if (least === null) {
    const { track, by, ratio }: ITimingReach = reach(law.most ?? guess) ?? { track: 0, by: "speed", ratio: 0 };
    return refusePath({
      kind: "missed",
      value: ratio,
      expected: "Speeds at both ends that this pace can join within all limits",
      reason: `At every duration this pace exceeds ${sayLimit(along, track, by)}${law.most === null ? "" : `, in its longest by a factor of ${Number(ratio.toPrecision(6))}`}.`,
      fix: "State lower speeds at the ends, a longer way or greater limits.",
    });
  }
  return {
    success: true,
    value: {
      least,
      most: law.most,
      tight: first === null ? null : { track: first.track, by: first.by },
      draw: (duration: number): IAutoMovieStagingResult<ITimingPieces> => {
        const pieces: Pick<ITimingPieces, "times" | "coefficients"> = law.draw(duration);
        const worst: ITimingReach | null = law.scales || duration === least ? null : reach(duration);
        if (worst !== null && worst.ratio > 1 + SPEED_ROUNDING)
          return refusePath({
            kind: "missed",
            value: duration,
            expected: "A duration at which this pace keeps all limits",
            reason: `In ${Number(duration.toPrecision(6))} s this pace exceeds ${sayLimit(along, worst.track, worst.by)} by a factor of ${Number(worst.ratio.toPrecision(6))}. It keeps all of them in ${Number(least.toPrecision(6))} s.`,
            fix: `State ${Number(least.toPrecision(6))} s, or other speeds at the ends.`,
          });
        return { success: true, value: { ...pieces, limited: limitedSpans(pieces, tracks) } };
      },
      refuse: law.refuse,
    },
  };
}
