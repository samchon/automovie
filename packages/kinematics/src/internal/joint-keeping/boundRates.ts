import type { IAutoMovieResolvedPart } from "@automovie/interface";

import type { AutoMovieKinematicsPoseSolve } from "../../services/AutoMovieKinematicsPoseSolve";
import type { IRateBound } from "../schedule-setting/IRateBound";

/** Write bounds of rates in the order in which a solve counts the freedoms of a part. */
export function boundRates(
  unknowns: readonly IAutoMovieResolvedPart.IUnknown[],
  bound: IRateBound,
): AutoMovieKinematicsPoseSolve.IRates {
  const free: readonly [number, number] = [-Infinity, Infinity];
  const all: readonly (readonly [number, number])[] = unknowns.flatMap(
    ({ body, root, coordinates }) => [
      ...(root ? Array.from({ length: 6 }, () => bound(body, "root") ?? free) : []),
      ...Array.from(coordinates, (coordinate) => bound(body, coordinate) ?? free),
    ],
  );
  return {
    least: Float64Array.from(all, ([least]) => least),
    most: Float64Array.from(all, ([, most]) => most),
  };
}
