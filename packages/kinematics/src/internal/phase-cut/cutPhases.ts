import type {
  IAutoMovieResolvedPhase,
  IAutoMovieResolvedSchedule,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { AutoMovieKinematicsPhaseCut } from "../../services/AutoMovieKinematicsPhaseCut";
import type { IMomentGroups } from "./IMomentGroups";
import { checkHolders } from "./checkHolders";
import { checkIntervals } from "./checkIntervals";
import { checkLifetimes } from "./checkLifetimes";
import { checkLoads } from "./checkLoads";
import { checkSeconds } from "./checkSeconds";
import { dividePhases } from "./dividePhases";
import { groupMoments } from "./groupMoments";
import { nearestCut } from "./nearestCut";

/**
 * Join near moments, check what only times can show and divide the time into phases.
 *
 * The phases stand beside all that is told. What has no length is in none of them, and
 * bodies, loads and holders are read without it, so no finding repeats another.
 */
export function cutPhases({
  staging,
  seconds,
  missed,
}: AutoMovieKinematicsPhaseCut.IProps): IAutoMovieStagingResult<IAutoMovieResolvedSchedule, IAutoMovieResolvedSchedule> {
  const nearest: number = nearestCut(staging.staging.tolerance.time);
  const groups: IMomentGroups = groupMoments(seconds, nearest);
  const joined: Float64Array = seconds.map(
    (second: number, moment: number): number =>
      groups.of[moment] < 0 ? second : groups.seconds[groups.of[moment]],
  );
  const phases: readonly IAutoMovieResolvedPhase[] = dividePhases(
    staging,
    groups,
  );
  const value: IAutoMovieResolvedSchedule = { seconds: joined, phases, missed };
  const errors = [
    ...checkSeconds(staging, seconds, nearest),
    ...checkIntervals(staging, groups, seconds),
    ...checkLifetimes(staging, groups),
    ...checkLoads(staging, phases, joined),
    ...checkHolders(staging, groups),
  ];
  return errors.length === 0
    ? { success: true, value }
    : { success: false, value, errors };
}
