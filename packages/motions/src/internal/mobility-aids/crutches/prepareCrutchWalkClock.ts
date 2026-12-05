import type {
  IAutoMovieMotionHumanAidWalk,
  IAutoMovieMotionHumanCrutchWalk,
} from "@automovie/interface";
import type { ICrutchWalkTrajectoryClock } from "./ICrutchWalkTrajectoryClock";
import { crutchWalkTrajectoryRefuse } from "./crutchWalkTrajectoryRefuse";
import type { ICrutchWalkTrajectoryStationClock } from "./ICrutchWalkTrajectoryStationClock";
import { CRUTCH_WALK_TRAJECTORY_ADVANCE } from "./CRUTCH_WALK_TRAJECTORY_ADVANCE";

/**
 * The common clock of a crutch walk's stations.
 *
 *   The clock opens with a stance of a quarter of the first station, then
 *   per station the crutches' advance over `ADVANCE` of its time and the
 *   body's swing over the rest.
 *
 * @param params The walk.
 * @returns The clock.
 * @throws When there is no station, or a station is not finite or has no
 *   positive time.
 */
export function prepareCrutchWalkClock(params: IAutoMovieMotionHumanCrutchWalk): ICrutchWalkTrajectoryClock {
  if (params.stations.length === 0)
    return crutchWalkTrajectoryRefuse("stations", 0, "a crutch walk needs at least one station");
  const ready: number = params.stations[0]!.duration / 4;
  const stations: ICrutchWalkTrajectoryStationClock[] = [];
  let start: number = ready;
  for (let i: number = 0; i < params.stations.length; ++i) {
    const station: IAutoMovieMotionHumanAidWalk.IStation =
      params.stations[i]!;
    if (station.duration <= 0)
      return crutchWalkTrajectoryRefuse("stations", i, "the station time must be positive");
    stations.push({
      lift: start,
      plant: start + CRUTCH_WALK_TRAJECTORY_ADVANCE * station.duration,
      land: start + station.duration,
    });
    start += station.duration;
  }
  return { ready, stations };
}
