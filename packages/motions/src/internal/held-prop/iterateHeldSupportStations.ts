import { AutoMovieCoreVector3 } from "@automovie/core";
import type { IAutoMovieMotionHumanGrasp } from "@automovie/interface";

import { GRASP_USE_TILTS } from "../grasp/GRASP_USE_TILTS";
import { prepareHumanGraspReachAround } from "../grasp/prepareHumanGraspReachAround";
import { HUMAN_GRASP_TURNS } from "./HUMAN_GRASP_TURNS";
import type { IHeldSupportStation } from "./IHeldSupportStation";

/**
 * Try the authored station before extending the search along its measured
 * material span. The caller admits each station with the same material and
 * whole-arm bounds and keeps the first station with a clear grip.
 */
export function* iterateHeldSupportStations(
  middle: IAutoMovieMotionHumanGrasp.ITarget,
  length: number,
): Iterable<IHeldSupportStation> {
  yield* tilts(middle, 0, HUMAN_GRASP_TURNS);
  if (length <= 0) return;

  const turns: number[] = HUMAN_GRASP_TURNS.flatMap(
    (turn: number, index: number): number[] =>
      index === 0 ? [turn] : [(HUMAN_GRASP_TURNS[index - 1]! + turn) / 2, turn],
  );
  for (const station of [-0.25, 0.25, -0.5, 0.5]) {
    const grip: IAutoMovieMotionHumanGrasp.ITarget = {
      ...middle,
      point: AutoMovieCoreVector3.add(
        middle.point,
        AutoMovieCoreVector3.scale(middle.axis, station * length),
      ),
    };
    yield* tilts(grip, station, turns);
  }

  function* tilts(
    grip: IAutoMovieMotionHumanGrasp.ITarget,
    station: number,
    turns: readonly number[],
  ): Iterable<IHeldSupportStation> {
    const frames: readonly IAutoMovieMotionHumanGrasp.ITarget[] =
      turns.map(prepareHumanGraspReachAround(grip));
    for (const [index, tilt] of GRASP_USE_TILTS.entries())
      yield { grip, station, tilt, frames, last: index === GRASP_USE_TILTS.length - 1 };
  }
}
