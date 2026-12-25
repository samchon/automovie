import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";

import type { ILine } from "./ILine";
import { jumpInto } from "./jumpInto";

/**
 * Take the jumps out of a number that is a cubic in each leg: a bend, or a slope.
 *
 * A jump between two legs is spread over a stretch with half of it on each side. What is
 * added before the joint is what is taken behind it, so the sum over each leg stays, and
 * with it the angle or the height that the legs state. A jump from what is there at the
 * begin has no leg before it. There the number goes past that of the leg by half of the
 * jump and comes back, which keeps the sum as well.
 *
 * @param legs Legs in order, each from the end of the one before it.
 * @param first The number that is there at the begin, or `null` when nothing moves there.
 * @param reach Metres over which a jump may be spread. A leg gives up to half of itself at
 *   each end.
 */
export function easeJumps(
  legs: readonly ILine[],
  first: number | null,
  reach: (jump: number, atBegin: boolean) => number,
): readonly ILine[] {
  const lengthOf = (leg: ILine): number => leg.to - leg.from;
  const lines: ILine[] = [];
  legs.forEach((leg, index) => {
    const length: number = lengthOf(leg);
    const [before, after] = [legs[index - 1], legs[index + 1]];
    const enters: number = jumpInto(leg, before, first);
    const leaves: number = after ? jumpInto(after, leg, first) : 0;
    const head: number = enters === 0 ? 0
      : before ? Math.min(reach(enters, false), length, lengthOf(before)) : Math.min(reach(enters, true), length / 2);
    const tail: number = leaves === 0 ? 0 : Math.min(reach(leaves, false), length, lengthOf(after!));
    /** What is added at a distance from the begin of the leg. It is linear between the cuts. */
    const added = (s: number): number => {
      let value: number = 0;
      if (before && s < head / 2) value -= (enters * (head / 2 - s)) / head;
      else if (!before && s < head)
        value += enters * (s < head / 2 ? (3 * s) / head - 1 : 1 - s / head);
      if (s > length - tail / 2)
        value += (leaves * (s - length + tail / 2)) / tail;
      return value;
    };
    const cuts: readonly number[] = [...new Set([0, head / 2, ...(before ? [] : [head]), length - tail / 2, length])].sort((
      a,
      b,
    ) => a - b);
    for (let cut: number = 1; cut < cuts.length; ++cut) {
      const [from, to] = [cuts[cut - 1]!, cuts[cut]!];
      const coefficients: Float64Array = new Float64Array(4);
      AutoMovieGeometryCubicPieceOperations.restartCubicPiece(coefficients, 0, leg.coefficients, 0, from);
      const [low, high] = [added(from), added(to)];
      coefficients[0] = coefficients[0]! + low;
      coefficients[1] = coefficients[1]! + (high - low) / (to - from);
      lines.push({ from: leg.from + from, to: cut === cuts.length - 1 ? leg.to : leg.from + to, coefficients });
    }
  });
  return lines;
}
