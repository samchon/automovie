import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import { chainCurves } from "./chainCurves";
import { cutCurve } from "./cutCurve";
import { standCurve } from "./standCurve";
import { unrollCurve } from "./unrollCurve";

/**
 * Write two entries of one body and one holder, the second from the end of the first, as one.
 *
 * No value changes. Where only one of them moves something, it stands in the other one: a coordinate
 * at the number that is stated there, and a root, of which nothing is stated there, at the seam.
 */
export function followPieces(
  front: IAutoMovieResolvedPieces,
  behind: IAutoMovieResolvedPieces,
): IAutoMovieResolvedPieces {
  const chain = (
    kind: IAutoMovieStagedCurve["kind"],
    before: IAutoMovieStagedCurve | null,
    after: IAutoMovieStagedCurve | null,
    stands: readonly [ArrayLike<number>, ArrayLike<number>],
  ): IAutoMovieStagedCurve =>
    chainCurves([
      before === null
        ? standCurve(kind, stands[0], front.interval)
        : coverTime(before, front.interval),
      after === null
        ? standCurve(kind, stands[1], behind.interval)
        : coverTime(after, behind.interval),
    ]);
  const root = (kind: "place" | "attitude"): IAutoMovieStagedCurve | null => {
    const [before, after] = [front[kind], behind[kind]];
    const seam: ArrayLike<number> | null =
      after !== null
        ? valuesAt(after, behind.interval.start, "right")
        : before !== null
          ? valuesAt(before, front.interval.end, "left")
          : null;
    return seam === null ? null : chain(kind, before, after, [seam, seam]);
  };
  return {
    ...front,
    interval: { start: front.interval.start, end: behind.interval.end },
    place: root("place"),
    attitude: root("attitude"),
    coordinates: front.coordinates.map((before, coordinate) => {
      const after: IAutoMovieStagedCurve | null = behind.coordinates[coordinate]!;
      const [first, last]: readonly [number, number] = [
        front.still[coordinate]!,
        behind.still[coordinate]!,
      ];
      return before === null && after === null && first === last
        ? null
        : chain("scalar", before, after, [[first], [last]]);
    }),
  };
}

/** A curve over exactly these seconds. Where it has no piece it keeps the number of its nearest end. */
function coverTime(
  curve: IAutoMovieStagedCurve,
  { start, end }: IAutoMovieMotionInterval,
): IAutoMovieStagedCurve {
  const whole: IAutoMovieStagedCurve = unrollCurve(curve);
  const [first, last]: readonly [number, number] = [
    whole.times[0]!,
    whole.times.at(-1)!,
  ];
  if (end <= first)
    return standCurve(curve.kind, valuesAt(whole, first, "right"), { start, end });
  if (last <= start)
    return standCurve(curve.kind, valuesAt(whole, last, "left"), { start, end });
  return chainCurves([
    ...(start < first ? [standCurve(curve.kind, valuesAt(whole, first, "right"), { start, end: first })] : []),
    cutCurve(whole, Math.max(start, first), Math.min(end, last)),
    ...(last < end ? [standCurve(curve.kind, valuesAt(whole, last, "left"), { start: last, end })] : []),
  ]);
}

function valuesAt(
  curve: IAutoMovieStagedCurve,
  second: number,
  side: "left" | "right",
): Float64Array {
  const values: Float64Array = new Float64Array(curve.width);
  AutoMovieGeometryCubicPieceOperations.readStagedCurve(
    curve,
    second,
    side,
    values,
  );
  return values;
}
