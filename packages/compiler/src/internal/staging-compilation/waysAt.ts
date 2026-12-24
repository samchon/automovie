import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryQuaternion,
} from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import type { AutoMovieKinematicsStatementMeasuring } from "@automovie/kinematics";

import type { IPlayedWay } from "./IPlayedWay";
import { turningOf } from "./turningOf";

/** Read where every way that runs at a second is, with its velocity on one side. */
export function waysAt(
  ways: readonly IPlayedWay[],
  second: number,
  side: AutoMovieCompilerSide,
): readonly AutoMovieKinematicsStatementMeasuring.IWay[] {
  return ways
    .filter(({ interval }) => interval.start <= second && second <= interval.end)
    .map((
      { way, interval, place, attitude },
    ): AutoMovieKinematicsStatementMeasuring.IWay => {
      // At its first and at its last second a way has a velocity on one side alone.
      const inside: AutoMovieCompilerSide = second <= interval.start ? "right" : second >= interval.end ? "left" : side;
      const values: Float64Array = Float64Array.of(0, 0, 0, 0, 0, 0, 1);
      const rates: Float64Array = new Float64Array(7);
      AutoMovieGeometryCubicPieceOperations.readStagedCurve(place, second, inside, values, rates, 0);
      if (attitude !== null)
        AutoMovieGeometryCubicPieceOperations.readStagedCurve(attitude, second, inside, values, rates, 3);
      const turn: IAutoMovieQuaternion = { x: values[3]!, y: values[4]!, z: values[5]!, w: values[6]! };
      const linear: IAutoMovieVector3 = { x: rates[0]!, y: rates[1]!, z: rates[2]! };
      return {
        statement: way.statement,
        at: {
          position: { x: values[0]!, y: values[1]!, z: values[2]! },
          rotation: AutoMovieGeometryQuaternion.normalize(turn),
        },
        velocity: { linear, angular: turningOf(turn, { x: rates[3]!, y: rates[4]!, z: rates[5]!, w: rates[6]! }) },
      };
    });
}
