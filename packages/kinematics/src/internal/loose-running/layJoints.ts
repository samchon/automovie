import type {
  IAutoMovieResolvedPieces,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import { overwriteCurve } from "../curve-writing/overwriteCurve";
import { standCurve } from "../curve-writing/standCurve";
import type { ILaidRun } from "../piece-joining/ILaidRun";
import { chainParted } from "../piece-joining/chainParted";

/**
 * Lay the loose joints of runs into the movement of the joints, before anything hangs on them, with the
 * links that came off. One that was off already lies where it was until a run moves it.
 *
 * @param pieces One entry for each body over its whole time. It stays one.
 */
export function layJoints(
  pieces: readonly IAutoMovieResolvedPieces[],
  runs: readonly ILaidRun[],
): readonly IAutoMovieResolvedPieces[] {
  const byBody: Map<number, IAutoMovieResolvedPieces[]> = new Map();
  for (let r: number = 0; r < runs.length; ++r) {
    const runPieces = runs[r]!.run.pieces;
    for (let i: number = 0; i < runPieces.length; ++i) {
      const piece: IAutoMovieResolvedPieces = runPieces[i]!;
      let hasJoint: boolean = piece.parted !== undefined;
      if (!hasJoint) {
        for (let c: number = 0; c < piece.coordinates.length; ++c) {
          if (piece.coordinates[c] !== null) {
            hasJoint = true;
            break;
          }
        }
      }
      if (!hasJoint) continue;
      let list: IAutoMovieResolvedPieces[] | undefined = byBody.get(piece.body);
      if (list === undefined) {
        list = [];
        byBody.set(piece.body, list);
      }
      list.push(piece);
    }
  }
  if (byBody.size === 0) return pieces;
  return pieces.map((one) => {
    const own: readonly IAutoMovieResolvedPieces[] | undefined = byBody.get(one.body);
    if (own === undefined) return one;
    const still: Float64Array = one.still.slice();
    const coordinates: readonly (IAutoMovieStagedCurve | null)[] = one.coordinates.map(
      (below, coordinate) =>
        own.reduce(
          (
            before: IAutoMovieStagedCurve | null,
            { interval, coordinates: moved },
          ) => {
            const curve: IAutoMovieStagedCurve | null = moved[coordinate] ?? null;
            if (curve === null) return before;
            const values: Float64Array = Float64Array.of(curve.coefficients[0]!);
            if (interval.start <= one.interval.start)
              still[coordinate] = values[0]!;
            return overwriteCurve({
              kind: "scalar",
              before: before ?? standCurve("scalar", [one.still[coordinate]!], one.interval),
              curve,
              values,
              time: interval,
              life: one.interval,
            });
          },
          below,
        ),
    );
    const parted: NonNullable<IAutoMovieResolvedPieces["parted"]> = chainParted([one, ...own], one.interval.end);
    return { ...one, coordinates, still, ...(parted.length === 0 ? {} : { parted }) };
  });
}
