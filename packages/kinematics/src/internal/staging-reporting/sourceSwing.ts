import {
  AutoMovieGeometryBernsteinAlgebra64,
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryExactPolynomialsOperations,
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
    return knots.slice(1).flatMap((to, index) => {
      const start = knots[index]!;
      const cubic = coordinateCubic(motion, body, coordinate, start);
      const { interior } = AutoMovieGeometryExactPolynomialsOperations.encloseCubicLevel(cubic, to - start, 0);
      return [to, ...interior.flatMap((root) => {
        const projected = AutoMovieGeometryExactPolynomialsOperations.projectCubicRoot(root, start);
        return [Math.max(start, projected.start), Math.min(to, projected.end)];
      })];
    });
  });
  return {
    unit: "share",
    cuts: [...turns, ...existenceEdges(body)],
    enclose: (start, end) => {
      const absent = missingBody(body, start, "right");
      if (absent) return absent;
      const seconds: number = end - start;
      let sum: readonly number[] = new Array<number>(7).fill(0);
      let mixed: number = 0;
      let first: number = 0;
      let last: number = 0;
      for (const { coordinate, range } of swings) {
        const cubic: Float64Array = coordinateCubic(motion, body, coordinate, start);
        const controls = monomialControls(cubic, seconds);
        const square = (value: number): number => {
          const share: number = value / halfOf(range, value);
          return share * share;
        };
        const [low, high] = controlRange(controls);
        if (low < 0 && high > 0 && -range.least !== range.most) {
          // The two signs may have distinct radii inside one clock step.
          mixed += Math.max(square(low), square(high));
          first += square(cubic[0]!);
          last += square(AutoMovieGeometryCubicPieceOperations.cubicValue(cubic, 0, seconds));
          continue;
        }
        const half: number = halfOf(range, low < 0 ? low : high);
        const share: readonly number[] = controls.map((one) => one / half);
        sum = AutoMovieGeometryBernsteinAlgebra64.addS(sum, AutoMovieGeometryBernsteinAlgebra64.product(share, share));
      }
      const [least, most] = controlRange(sum);
      return rangeOf({ least, most: most + mixed, first: sum[0]! + first, last: sum[6]! + last }, "proof");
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
