import type {
  IAutoMovieResolvedPieces,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import { chainCurves } from "../curve-writing/chainCurves";
import { coverTime } from "../curve-writing/coverTime";
import { standCurve } from "../curve-writing/standCurve";
import { chainParted } from "./chainParted";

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
    if (before && after)
      return chainCurves([coverTime(before, front.interval), coverTime(after, behind.interval)]);
    const seam: ArrayLike<number> | null =
      after !== null
        ? coverTime.valuesAt(after, behind.interval.start, "right")
        : before !== null
          ? coverTime.valuesAt(before, front.interval.end, "left")
          : null;
    return seam === null ? null : chain(kind, before, after, [seam, seam]);
  };
  const parted: NonNullable<IAutoMovieResolvedPieces["parted"]> = chainParted(
    [front, behind],
    behind.interval.end,
  );
  return {
    ...front,
    ...(parted.length === 0 ? {} : { parted }),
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
