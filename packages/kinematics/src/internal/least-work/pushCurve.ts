import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieRigRange,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import { cubicLevels } from "./cubicLevels";
import { curveStretch } from "./curveStretch";
import { cutSeconds } from "./cutSeconds";
import { restartCubic } from "./restartCubic";
import { sumCubics } from "./sumCubics";

/**
 * Move a number only as far as two bounds beside a curve push it, or give `null` when they never do.
 *
 * It stands while it lies between them. One that comes against it takes it along, and it stays where
 * that one turns back. So it remembers how far it was pushed, as a ratchet does.
 *
 * @param room Where the bounds lie beside the curve, the greater one above the other.
 * @param value The number at the begin of the interval.
 */
export function pushCurve(
  curve: IAutoMovieStagedCurve,
  room: IAutoMovieRigRange,
  value: number,
  interval: IAutoMovieMotionInterval,
): IAutoMovieStagedCurve | null {
  const { cubicTurns, cubicValue } = AutoMovieGeometryCubicPieceOperations;
  const times: number[] = [];
  const coefficients: number[] = [];
  let at: number = value;
  let isPushed: boolean = false;
  const seconds: readonly number[] = cutSeconds([curve], interval, []);
  for (let piece: number = 1; piece < seconds.length; ++piece) {
    const [start, end]: readonly [number, number] = [
      seconds[piece - 1]!,
      seconds[piece]!,
    ];
    const own: Float64Array = curveStretch(curve, { start, end })!.coefficients;
    const cuts: readonly number[] = [
      0,
      ...cubicTurns(own, 0, 0, end - start),
      end - start,
    ];
    for (let index: number = 1; index < cuts.length; ++index) {
      const [from, to]: readonly [number, number] = [
        cuts[index - 1]!,
        cuts[index]!,
      ];
      if (from >= to) continue;
      const [before, after]: readonly [number, number] = [
        cubicValue(own, 0, from),
        cubicValue(own, 0, to),
      ];
      // Between two turns the curve runs one way, so only the bound behind it can push.
      const beside: number = after > before ? room.least : room.most;
      const isReached: boolean = after > before
        ? after + beside > at
        : after < before && after + beside < at;
      if (!isReached) {
        stand(start + from);
        continue;
      }
      const isMet: boolean = after > before
        ? before + beside >= at
        : before + beside <= at;
      const met: number = isMet
        ? from
        : (cubicLevels(own, end - start, at - beside).find((
          second: number,
        ): boolean => from < second && second < to) ?? to);
      if (from < met) stand(start + from);
      if (met < to) {
        times.push(start + met);
        coefficients.push(...restartCubic(sumCubics([own], [1], beside), met));
      }
      at = after + beside;
      isPushed = true;
    }
  }
  if (!isPushed) return null;
  return {
    kind: "scalar",
    width: 1,
    times: Float64Array.of(...times, interval.end),
    coefficients: Float64Array.from(coefficients),
  };

  function stand(second: number): void {
    times.push(second);
    coefficients.push(at, 0, 0, 0);
  }
}
