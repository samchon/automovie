import type {
  IAutoMovieMotionInterval,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

/** Parts of a piece at which it is compared. One place alone would miss a wave that crosses the line there. */
const READ: readonly number[] = [1 / 4, 1 / 2, 3 / 4];

/**
 * Write numbers that are known at each second as straight pieces.
 *
 * A piece is halved until it meets the numbers between its ends, or until it is as short as an
 * instant may be wrong, as beside a jump. Numbers that never change are one piece.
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
    const open: { readonly from: number; readonly to: number; readonly first: readonly number[]; readonly last: readonly number[] }[] = [
      { from: stretch.start, to: end, first: opened, last: closed },
    ];
    for (let piece = open.pop(); piece; piece = open.pop()) {
      const { from, to, first, last } = piece;
      const between = READ.map((part) =>
        read(stretch, from + part * (to - from)),
      );
      if (between.some((one) => !one)) return null;
      const met: boolean = to - from <= shortest || between.every((
        one,
        place,
      ) =>
        Math.sqrt(one!.reduce((sum, value, number) => {
          const error = value - first[number]! - READ[place]! * (last[number]! - first[number]!);
          return sum + error * error;
        }, 0)) <= allowed);
      if (met) {
        times.push(to);
        pieces.push([first, last, to - from]);
        continue;
      }
      const middle = from + (to - from) / 2;
      if (middle <= from || middle >= to) return null;
      open.push(
        { from: middle, to, first: between[1]!, last },
        { from, to: middle, first, last: between[1]! },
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
