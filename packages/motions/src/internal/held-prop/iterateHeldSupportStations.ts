import type { IAutoMovieMotionHumanGrasp } from "@automovie/interface";
import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IHeldSupportStation } from "./IHeldSupportStation";
import { HUMAN_GRASP_TURNS } from "../../compose/internal/HUMAN_GRASP_TURNS";
import { HumanGraspUse } from "../../handling/internal/HumanGraspUse";

/*
 * Try the authored station before extending the search along its measured
 * material span. The caller admits each station with the same material and
 * whole-arm bounds and keeps the first station with a clear grip.
 */
export function* iterateHeldSupportStations(
  middle: IAutoMovieMotionHumanGrasp.ITarget,
  length: number,
): Iterable<IHeldSupportStation> {
  for (const tilt of HumanGraspUse.OBLIQUE)
    yield { grip: middle, station: 0, tilt, turns: HUMAN_GRASP_TURNS };
  if (length <= 0) return;

  const turns: number[] = HUMAN_GRASP_TURNS.flatMap(
    (turn: number, index: number): number[] =>
      index === 0
        ? [turn]
        : [(HUMAN_GRASP_TURNS[index - 1]! + turn) / 2, turn],
  );
  for (const station of [-0.25, 0.25, -0.5, 0.5]) {
    const grip: IAutoMovieMotionHumanGrasp.ITarget = {
      ...middle,
      point: AutoMovieEngineVector3.add(
        middle.point,
        AutoMovieEngineVector3.scale(middle.axis, station * length),
      ),
    };
    for (const tilt of HumanGraspUse.OBLIQUE)
      yield { grip, station, tilt, turns };
  }
}
