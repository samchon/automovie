import type { IBodyPiece } from "./IBodyPiece";
import type { IBodyShare } from "./IBodyShare";
import { readBodyShares } from "./readBodyShares";

/**
 * Lay a quadratic spline over the windows in which bodies change.
 *
 * A window begins and ends at zero without a rate, except where the motion
 * itself begins or ends and at a jump, where the curve has a value of its own.
 *
 * @param props.knots Increasing times that hold every end of a window and every jump.
 * @param props.windows Spans in order, apart from each other.
 * @param props.jumps The times at which the curve begins anew.
 * @param props.interval The whole motion.
 */
export function prepareBodySpline(props: {
  readonly knots: readonly number[];
  readonly windows: readonly { readonly from: number; readonly to: number }[];
  readonly jumps: ReadonlySet<number>;
  readonly interval: { readonly from: number; readonly to: number };
}) {
  const { knots, windows, jumps, interval } = props;
  const pieces: IBodyPiece[] = [];
  let count: number = 0;
  for (const { from, to } of windows) {
    // A window that merely ends at a jump leaves the reference as it is beyond.
    const free = (time: number): boolean =>
      time === interval.from || time === interval.to || (from < time && time < to);
    const cuts: number[] = [from, ...knots.filter((time) => from < time && time < to && jumps.has(time)), to];
    for (const [i, end] of cuts.slice(1).entries()) {
      const begin: number = cuts[i]!;
      const list: number[] = [
        ...new Array<number>(free(begin) ? 3 : 1).fill(begin),
        ...knots.filter((time) => begin < time && time < end),
        ...new Array<number>(free(end) ? 3 : 1).fill(end),
      ];
      // A piece needs a control. One that begins and ends at zero needs two knots between.
      if (list.length < 4) continue;
      pieces.push({ from: begin, to: end, knots: list, first: count });
      count += list.length - 3;
    }
  }
  return {
    /** The number of controls of all pieces. */
    count,
    pieces: pieces as readonly IBodyPiece[],
    /** What a time takes of the controls. Nothing outside the windows. */
    read: (time: number, left: boolean): IBodyShare[] => readBodyShares(pieces, time, left),
    /**
     * The two knots whose blossom each control is. The curve between them is one
     * polynomial. Two equal ones stand where a piece begins or, `left`, ends.
     */
    spans: pieces.flatMap(({ knots: list }) => list.slice(0, -3).map((_, i) => ({
      from: list[i + 1]!, to: list[i + 2]!, left: list[i + 1] === list[list.length - 1] }))),
    /**
     * What the change costs over time, in units of the time constant.
     *
     * The square of a spline is at most that of its controls under its own
     * weights, and so is the square of its rate, a linear spline over the
     * differences of the controls. The integrals of those weights are a third and
     * a half of the knots that they span.
     */
    costs(pace: number) {
      const weights: number[] = [];
      const links: { readonly control: number; readonly weight: number }[] = [];
      for (const { knots: list, first } of pieces) {
        const last: number = list.length - 4;
        const bend = (i: number): number => 2 * pace / (list[i + 3]! - list[i + 1]!);
        for (let i: number = 0; i <= last; ++i) {
          let weight: number = (list[i + 3]! - list[i]!) / (3 * pace);
          // Beyond a zero end stands a control that is zero.
          if (i === 0 && list[0] !== list[1]) weight += bend(-1);
          if (i === last && list[last + 3] !== list[last + 2]) weight += bend(last);
          weights.push(weight);
          if (i < last) links.push({ control: first + i, weight: Math.sqrt(bend(i)) });
        }
      }
      return { weights, links };
    },
    /** The controls before and after each jump inside a window. */
    seams: pieces.slice(1).flatMap((piece, i) => {
      const before: IBodyPiece = pieces[i]!;
      return before.to === piece.from && jumps.has(piece.from)
        ? [{ time: piece.from, before: piece.first - 1, after: piece.first }] : [];
    }),
  };
}
