import {
  AutoMovieGeometryDenseLinearAlgebraOperations,
  AutoMovieGeometryMath,
} from "@automovie/geometry";

import type { IWayPart } from "./IWayPart";
import type { IWayState } from "./IWayState";

/**
 * Prepare the way between two states by three cubics whose second derivative does not
 * jump. Three pieces have three third derivatives, and these are what the end asks for:
 * its value, its slope and its bend. Between two states at rest this is the eased step.
 *
 * @param bends Shares of the stretch at which the pieces meet.
 */
export function crossStates(
  bends: readonly [number, number],
): (from: number, to: number, begin: IWayState, end: IWayState) => IWayPart {
  const shares: readonly number[] = [0, ...bends, 1];
  const rows: readonly (readonly number[])[] = ([0, 1, 2] as const).map(
    (order) =>
      [0, 1, 2].map(
        (piece) => later(shares[piece]!, order) - later(shares[piece + 1]!, order),
      ),
  );
  // The answer to each of the three conditions alone.
  const answers: readonly (readonly number[])[] = [0, 1, 2].map((one) =>
    AutoMovieGeometryDenseLinearAlgebraOperations.solveDenseSystem(rows, [0, 1, 2].map((
      other,
    ) => (one === other ? 1 : 0)))!);
  return (from, to, begin, end) => {
    const length: number = to - from;
    const pieces: number[][] = [[], [], []];
    begin.value.forEach((value, c) => {
      const [slope, bend] = [begin.slope[c]! * length, begin.bend[c]! * length * length];
      const missing: readonly number[] = [
        end.value[c]! - value - slope - bend / 2,
        end.slope[c]! * length - slope - bend,
        end.bend[c]! * length * length - bend,
      ];
      let state: readonly [number, number, number] = [value, slope, bend];
      pieces.forEach((piece, index) => {
        const third: number = missing.reduce((sum, one, row) => sum + one * answers[row]![index]!, 0);
        const u: number = shares[index + 1]! - shares[index]!;
        piece.push(state[0], state[1] / length, state[2] / 2 / (length * length), third / 6 / AutoMovieGeometryMath.pow(length, 3));
        state = [
          state[0] + u * (state[1] + u * (state[2] / 2 + (u * third) / 6)),
          state[1] + u * (state[2] + (u * third) / 2),
          state[2] + u * third,
        ];
      });
    });
    return {
      times: [from, from + bends[0] * length, from + bends[1] * length, to],
      coefficients: pieces.flat(),
    };
  };
}

/** What a third derivative of 1 from one share of a stretch on gives at its end. */
const later = (share: number, order: 0 | 1 | 2): number => {
  const rest: number = 1 - share;
  return order === 2
    ? rest
    : order === 1
      ? (rest * rest) / 2
      : AutoMovieGeometryMath.pow(rest, 3) / 6;
};
