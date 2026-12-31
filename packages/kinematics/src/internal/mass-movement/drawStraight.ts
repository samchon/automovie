import type {
  IAutoMovieMotionInterval,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

/** Parts of a piece at which it is compared. One place alone would miss a wave that crosses the line there. */
const READ: readonly number[] = [1 / 4, 1 / 2, 3 / 4];

/**
 * Write numbers that are known at each second as straight pieces.
 *
 * A piece is halved until it meets the numbers between its ends. Two
 * constant sides of a jump can be written separately once the crossing
 * lies within the time tolerance. Other unresolved pieces have no curve.
 *
 * @param cuts Seconds of all jumps, with both ends, rising.
 * @param allowed Greatest distance of the numbers from their piece.
 * @param shortest Seconds below which nothing is halved.
 * @returns Nothing where the numbers cannot be read.
 */
export function drawStraight(
  read: Reader,
  cuts: readonly number[],
  kind: "place" | "scalar",
  allowed: number,
  shortest: number,
): IAutoMovieStagedCurve | null {
  const times: number[] = [cuts[0]!];
  const pieces: (readonly [first: readonly number[], last: readonly number[], length: number])[] = [];
  for (const [index, end] of cuts.slice(1).entries()) {
    const stretch: IAutoMovieMotionInterval = { start: cuts[index]!, end };
    const [opened, closed] = [read(stretch, stretch.start), read(stretch, end)];
    if (!opened || !closed) return null;
    const open: {
      readonly from: number;
      readonly to: number;
      readonly first: readonly number[];
      readonly last: readonly number[];
      readonly middle?: { readonly second: number; readonly value: readonly number[] };
    }[] = [
      { from: stretch.start, to: end, first: opened, last: closed },
    ];
    for (let piece = open.pop(); piece; piece = open.pop()) {
      const { from, to, first, last, middle: known } = piece;
      const duration: number = to - from;
      const timesOf = READ.map((part) => from + part * duration);
      const middle: number = timesOf[1]!;
      if (middle <= from || middle >= to) {
        // No interior number remains on this clock. Re-reading either
        // endpoint cannot certify an unresolved change.
        if (duration <= 0 || first.some((value, i) => value !== last[i])) return null;
        times.push(to);
        pieces.push([first, last, duration]);
        continue;
      }
      const between = timesOf.map((at) =>
        at === from ? first : at === to ? last :
          known?.second === at ? known.value : read(stretch, at),
      );
      if (between.some((one) => !one)) return null;
      const met: boolean = between.every((
        one,
        place,
      ) =>
        Math.sqrt(one!.reduce((sum, value, number) => {
          const share: number = (timesOf[place]! - from) / duration;
          const error = value - first[number]! - share * (last[number]! - first[number]!);
          return sum + error * error;
        }, 0)) <= allowed);
      if (met) {
        times.push(to);
        pieces.push([first, last, to - from]);
        continue;
      }
      if (duration <= shortest) {
        let left = from;
        let right = to;
        for (const [slot, one] of between.entries()) {
          if (one!.every((value, i) => Object.is(value, first[i]))) left = timesOf[slot]!;
          else if (one!.every((value, i) => Object.is(value, last[i]))) right = Math.min(right, timesOf[slot]!);
          else return null;
        }
        if (left >= right) return null;
        // Locate the first representable second of the new constant
        // value. Never draw a slope across the jump.
        for (;;) {
          const at = left + (right - left) / 2;
          if (at <= left || at >= right) break;
          const one = read(stretch, at);
          if (!one) return null;
          if (one.every((value, i) => Object.is(value, first[i]))) left = at;
          else if (one.every((value, i) => Object.is(value, last[i]))) right = at;
          else return null;
        }
        if (right >= to) return null;
        times.push(right, to);
        pieces.push([first, first, right - from], [last, last, to - right]);
        continue;
      }
      open.push(
        { from: middle, to, first: between[1]!, last, middle: { second: timesOf[2]!, value: between[2]! } },
        { from, to: middle, first, last: between[1]!, middle: { second: timesOf[0]!, value: between[0]! } },
      );
    }
  }
  const start: readonly number[] = pieces[0]![0];
  const width: 1 | 3 = kind === "place" ? 3 : 1;
  if (
    pieces.every((ends) => ends.slice(0, 2).every((one) => (one as readonly number[]).every((
    value,
    number,
  ) => value === start[number])))
  )
    return { kind, width, times: Float64Array.of(cuts[0]!, cuts.at(-1)!), coefficients: Float64Array.from(start.flatMap((
      value,
    ) => [value, 0, 0, 0])) };
  return {
    kind,
    width,
    times: Float64Array.from(times),
    coefficients: Float64Array.from(
      pieces.flatMap(([first, last, length]) =>
        first.flatMap((value, number) => [
          value,
          (last[number]! - value) / length,
          0,
          0,
        ]),
      ),
    ),
  };
}

/** Reads some numbers at a second of a stretch, from its inner side at both ends. */
type Reader = (
  stretch: IAutoMovieMotionInterval,
  second: number,
) => readonly number[] | null;
