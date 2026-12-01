import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanPreparedCurve,
  IAutoMovieMotionHumanPreparedJoint,
  IAutoMovieVector3,
} from "@automovie/interface";

import { readPreparedVector } from "../../perform/internal/readPreparedVector";
import { prepareHumanCurve } from "./prepareHumanCurve";
import { prepareHumanFitKnots } from "./prepareHumanFitKnots";

/*
 * A joint's solved angles as replacing tracks, one over each stretch it has
 * them, through the solutions the track would otherwise miss.
 */
export function prepareHumanFitJoint(
  bone: AutoMovieHumanoidBone,
  angles: readonly (readonly [number, number, number] | undefined)[],
  seconds: readonly number[],
): IAutoMovieMotionHumanPreparedJoint[] {
  return angles.flatMap(
    (
      first: readonly [number, number, number] | undefined,
      start: number,
    ): IAutoMovieMotionHumanPreparedJoint[] => {
      if (first === undefined || angles[start - 1] !== undefined) return [];
      const after: number = angles.indexOf(undefined, start);
      const end: number = after === -1 ? angles.length : after;
      const values: readonly (readonly [number, number, number])[] = angles
        .slice(start, end)
        .flatMap((each) => (each === undefined ? [] : [each]));
      const times: readonly number[] = seconds.slice(start, end);
      function through(
        knots: readonly number[],
      ): IAutoMovieMotionHumanPreparedCurve {
        return prepareHumanCurve({
          type: "vector",
          keys: knots.map((knot: number) => ({
            type: "pass",
            time: times[knot]!,
            value: {
              x: values[knot]![0],
              y: values[knot]![1],
              z: values[knot]![2],
            },
          })),
        });
      }
      function misses(knots: readonly number[]): readonly number[] {
        const curve: IAutoMovieMotionHumanPreparedCurve = through(knots);
        return values.map(([x, y, z], i: number): number => {
          const read: IAutoMovieVector3 = readPreparedVector(curve, times[i]!);
          return Math.max(
            Math.abs(read.x - x),
            Math.abs(read.y - y),
            Math.abs(read.z - z),
          );
        });
      }
      return [
        {
          type: "joint",
          from: times[0]!,
          to: times[times.length - 1]!,
          bone,
          blend: "replace",
          angles: through(prepareHumanFitKnots(values.length, misses)),
        },
      ];
    },
  );
}
