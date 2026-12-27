import {
  AutoMovieGeometryBernsteinAlgebra64,
  AutoMovieGeometryCubicPieceOperations,
} from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieRigRange,
  IAutoMovieStagedBody,
} from "@automovie/interface";

import type { IMeasureContext } from "../motion-measuring/IMeasureContext";
import type { IMeasureSource } from "../motion-measuring/IMeasureSource";
import { controlRange } from "../motion-measuring/controlRange";
import { coordinateCubic } from "../motion-measuring/coordinateCubic";
import { coordinateKnots } from "../motion-measuring/coordinateKnots";
import { coordinateValue } from "../motion-measuring/coordinateValue";
import { cubicLevels } from "../least-work/cubicLevels";
import { existenceEdges } from "../motion-measuring/existenceEdges";
import { instantRange } from "../motion-measuring/instantRange";
import { missingBody } from "../motion-measuring/missingBody";
import { monomialControls } from "../motion-measuring/monomialControls";
import { rangeOf } from "../motion-measuring/rangeOf";

/**
 * How far a swing goes toward its elliptic border: the sum of the squares of both parts as
 * shares of their half-angles, 1 on the border.
 *
 * Between two knots and between the seconds at which a part changes its side it is one
 * polynomial of degree 6, which stays between its control values.
 */
export function sourceSwing(
  { motion }: IMeasureContext,
  number: number,
  swings: readonly ISwing[],
  interval: IAutoMovieMotionInterval,
): IMeasureSource {
  const body: IAutoMovieStagedBody = motion.bodies[number]!;
  const halfOf = (
    { least, most }: IAutoMovieRigRange,
    value: number,
  ): number => {
    const half: number = value < 0 ? -least : most;
    return half > 0 ? half : Infinity;
  };
  const turns: readonly number[] = swings.flatMap(({ coordinate }) => {
    const knots: readonly number[] = [
      interval.start,
      ...[...coordinateKnots(motion, body, [coordinate], interval)].sort((
        a,
        b,
      ) => a - b),
      interval.end,
    ];
    return knots.slice(1).flatMap((to, index) => [
      to,
      ...cubicLevels(coordinateCubic(motion, body, coordinate, knots[index]!), to - knots[index]!, 0).map((
        seconds,
      ) => knots[index]! + seconds),
    ]);
  });
  return {
    unit: "share",
    cuts: [...turns, ...existenceEdges(body)],
    enclose: (start, end) => {
      const absent = missingBody(body, start, "right");
      if (absent) return absent;
      const seconds: number = end - start;
      let sum: readonly number[] = new Array<number>(7).fill(0);
      for (const { coordinate, range } of swings) {
        const cubic: Float64Array = coordinateCubic(motion, body, coordinate, start);
        const half: number = halfOf(range, AutoMovieGeometryCubicPieceOperations.cubicValue(cubic, 0, seconds / 2));
        const share: readonly number[] = monomialControls(cubic, seconds).map((
          one,
        ) => one / half);
        sum = AutoMovieGeometryBernsteinAlgebra64.addS(sum, AutoMovieGeometryBernsteinAlgebra64.product(share, share));
      }
      const [least, most] = controlRange(sum);
      return rangeOf({ least, most, first: sum[0]!, last: sum[6]! }, "proof");
    },
    read: (second, side) =>
      missingBody(body, second, side) ??
      instantRange(swings.reduce((sum, { coordinate, range }) => {
        const value: number = coordinateValue(motion, body, coordinate, second, side);
        const share: number = value / halfOf(range, value);
        return sum + share * share;
      }, 0)),
  };
}

/** One of the two swings of a ball. */
interface ISwing {
  /** Number of its coordinate. */
  readonly coordinate: number;

  /** Both half-angles, the lower one negative. A side without room bounds nothing here. */
  readonly range: IAutoMovieRigRange;
}
