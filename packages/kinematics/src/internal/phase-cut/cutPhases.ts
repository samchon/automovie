import type { IAutoMovieResolvedPhase, IAutoMovieResolvedSchedule, IAutoMovieStagingResult } from "@automovie/interface";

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
 * Bodies, loads and holders are read only when every interval has a length, because
 * their findings would repeat the same mistake.
 */
export function cutPhases({
  staging,
  seconds,
  missed,
}: AutoMovieKinematicsPhaseCut.IProps): IAutoMovieStagingResult<IAutoMovieResolvedSchedule> {
  const nearest: number = nearestCut(staging.staging.tolerance.time);
  const outside = checkSeconds(staging, seconds, nearest);
  if (outside.length > 0) return { success: false, value: null, errors: outside };
  const groups: IMomentGroups = groupMoments(seconds, nearest);
  const disordered = checkIntervals(staging, groups, seconds);
  if (disordered.length > 0) return { success: false, value: null, errors: disordered };
  const joined: Float64Array = seconds.map((second: number, moment: number): number =>
    groups.of[moment] < 0 ? second : groups.seconds[groups.of[moment]]);
  const phases: readonly IAutoMovieResolvedPhase[] = dividePhases(staging, groups);
  const errors = [...checkLifetimes(staging, groups), ...checkLoads(staging, phases, joined), ...checkHolders(staging, groups)];
  if (errors.length > 0) return { success: false, value: null, errors };
  return { success: true, value: { seconds: joined, phases, missed } };
}
