import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanAidWalk,
  IAutoMovieMotionHumanCrutchWalk,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import type { ICrutchWalkTrajectoryClock } from "./ICrutchWalkTrajectoryClock";
import type { ICrutchWalkTrajectoryAdvance } from "./ICrutchWalkTrajectoryAdvance";
import { crutchWalkTrajectoryPivot } from "./crutchWalkTrajectoryPivot";
import { crutchWalkTrajectoryStationed } from "./crutchWalkTrajectoryStationed";

/*
 * One crutch's advances over the walk, from its staged frame: each station's
 * advance moves it from the frame the station before left it in to its carry
 * to this station.
 * Parameter start: The crutch's staged frame.
 * Parameter params: The walk.
 * Parameter timing: The walk's clock.
 * Parameter localTip: The named tip in the crutch's frame, or its origin.
 * Returns: One advance per station.
 */
export function crutchWalkTrajectoryAdvances(
  start: IAutoMovieRigidTransform,
  params: IAutoMovieMotionHumanCrutchWalk,
  timing: ICrutchWalkTrajectoryClock,
  localTip?: IAutoMovieVector3,
): ICrutchWalkTrajectoryAdvance[] {
  const centre: IAutoMovieVector3 = crutchWalkTrajectoryPivot(start, params, localTip);
  const floors: readonly IAutoMovieRigidTransform[] = params.stations.map(
    (station: IAutoMovieMotionHumanAidWalk.IStation): IAutoMovieRigidTransform =>
      crutchWalkTrajectoryStationed(start, centre, station),
  );
  return floors.map((next: IAutoMovieRigidTransform, i: number): ICrutchWalkTrajectoryAdvance => {
    const before: IAutoMovieRigidTransform = i === 0 ? start : floors[i - 1]!;
    const lift: number = timing.stations[i]!.lift;
    const plant: number = timing.stations[i]!.plant;
    return {
      start: lift,
      end: plant,
      duration: plant - lift,
      floor: [before, next],
      position: AutoMovieEngineVector3.prepareLerp(
        before.position,
        next.position,
      ),
      rotation: AutoMovieEngineQuaternion.prepareSlerp(
        before.rotation,
        next.rotation,
      ),
    };
  });
}
