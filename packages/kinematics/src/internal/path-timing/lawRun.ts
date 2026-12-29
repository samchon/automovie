import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { AutoMovieKinematicsPathTiming } from "../../services/AutoMovieKinematicsPathTiming";
import { DURATION_CLOSENESS } from "./DURATION_CLOSENESS";
import type { ITimingLaw } from "./ITimingLaw";
import type { ITimingPieces } from "./ITimingPieces";
import type { ITimingReach } from "./ITimingReach";
import type { ITimingRun } from "./ITimingRun";
import type { ITimingTrack } from "./ITimingTrack";
import { findStep } from "./findStep";
import { leastLaw } from "./leastLaw";
import { refusePath } from "./refusePath";
import { refuseStill } from "./refuseStill";
import { sayLimit } from "./sayLimit";
import { scaleSeconds } from "./scaleSeconds";
import { worstReach } from "./worstReach";

/**
 * A pace that a law gives, with the least duration at which it keeps all limits.
 *
 * From rest to rest one course at one duration tells it, because time only scales. With
 * a speed at an end the course changes with the duration, and the least one is searched.
 * Where no duration keeps them, the law is drawn all the same and that is told.
 *
 * @param tolerance Greatest error of the least duration, seconds.
 */
export function lawRun(
  along: readonly AutoMovieKinematicsPathTiming.ITrack[],
  tracks: readonly ITimingTrack[],
  law: ITimingLaw,
  tolerance: number,
): IAutoMovieStagingResult<ITimingRun, ITimingRun | null> {
  const reach = (duration: number): ITimingReach | null => worstReach(
    law.draw(duration),
    tracks,
  );
  const unit: number = law.steady ??
    Math.min(law.most ?? Infinity, Math.max(1, law.least));
  const first: ITimingReach | null = reach(unit);
  const guess: number = first === null ? 0 : unit * scaleSeconds(first);
  if (first !== null && guess === Infinity)
    return refuseStill(`${sayLimit(along, first.track, first.by)} is 0 and holds the way where it is.`);
  const least: number | null = law.scales || first === null
    ? Math.max(law.least, guess)
    : leastLaw(law, reach, guess, tolerance);
  if (least === null) {
    const fallbackDuration: number = law.most ?? guess;
    const fallback: ITimingReach | null = Object.is(fallbackDuration, unit)
      ? first
      : reach(fallbackDuration);
    const { track, by, ratio }: ITimingReach = fallback ??
      { track: 0, by: "speed", ratio: 0 };
    const { errors } = refusePath({
      kind: "missed",
      value: ratio,
      expected: "Speeds, seconds and a pace that keep all limits",
      reason: `At every duration this pace exceeds ${sayLimit(along, track, by)}${law.most === null ? "" : `, in its longest by a factor of ${Number(ratio.toPrecision(6))}`}.`,
      fix: "State lower speeds at the ends, marks further apart in time, a slower pace, a longer way or greater limits.",
    });
    return {
      success: false,
      value: {
        least: law.least,
        proven: law.least,
        free: law.most ?? Math.max(law.least, guess),
        most: law.most,
        tight: { track, by },
        draw: (duration: number): IAutoMovieStagingResult<ITimingPieces> => ({
          success: true,
          value: law.draw(duration),
        }),
        refuse: law.refuse,
      },
      errors,
    };
  }
  return {
    success: true,
    value: {
      least,
      proven: least === law.least ? least : least * (1 - DURATION_CLOSENESS),
      free: least,
      most: law.most,
      scales: law.scales,
      tight: first === null ? null : { track: first.track, by: first.by },
      draw: (
        duration: number,
      ): IAutoMovieStagingResult<ITimingPieces, ITimingPieces> => {
        const pieces: ITimingPieces = law.draw(duration);
        const sharp: ITimingTrack | undefined = tracks.find((
          { jerk }: ITimingTrack,
        ): boolean => jerk < Infinity);
        const step: number | null = sharp === undefined ? null : findStep(pieces);
        if (sharp !== undefined && step !== null)
          return { ...refusePath({
            kind: "conflict",
            value: step,
            expected: `A pace whose acceleration has no step, or no limit for ${sayLimit(along, sharp.index, "jerk")}`,
            reason: `The acceleration of this pace steps at ${Number(step.toPrecision(6))} s, so no change of it is bounded there.`,
            fix: "Leave out the limit, or state a fastest, eased or even pace.",
          }), value: pieces };
        // What is outside of the least and the greatest duration is told by the caller.
        const known: boolean = law.scales || duration <= least || (law.most !== null && duration > law.most);
        const worst: ITimingReach | null = known ? null : worstReach(pieces, tracks);
        if (worst !== null && scaleSeconds(worst) > 1 + DURATION_CLOSENESS)
          return { ...refusePath({
            kind: "missed",
            value: duration,
            expected: "A duration at which this pace keeps all limits",
            reason: `In ${Number(duration.toPrecision(6))} s this pace exceeds ${sayLimit(along, worst.track, worst.by)} by a factor of ${Number(worst.ratio.toPrecision(6))}. It keeps all of them in ${Number(least.toPrecision(6))} s.`,
            fix: `State ${Number(least.toPrecision(6))} s, or other speeds at the ends.`,
          }), value: pieces };
        return { success: true, value: pieces };
      },
      refuse: law.refuse,
    },
  };
}
