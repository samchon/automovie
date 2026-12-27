import type {
  IAutoMovieResolvedPieces,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import type { ITimed } from "../leg-solving/ITimed";
import { keepRange } from "./keepRange";
import { prescribedAt } from "./prescribedAt";
import { stopSlack } from "./stopSlack";

/**
 * Keep each coordinate inside its range between the seconds at which it was solved.
 *
 * A frame reads the composed curve, so it must see the physical stop even where
 * folding two curves introduced a new extremum. The next movement check measures
 * that frame there. Leave directly prescribed coordinates to the solve.
 *
 * @param stopped Receives the curves before braking where a later correction will be added.
 */
export function keepRanges(
  timed: ITimed,
  pieces: readonly IAutoMovieResolvedPieces[],
  stopped?: (
    body: number,
    curves: ReadonlyMap<number, IAutoMovieStagedCurve>,
  ) => void,
): readonly IAutoMovieResolvedPieces[] {
  const { staging } = timed;
  return pieces.map((one): IAutoMovieResolvedPieces => {
    const { rig } = staging.bodies[one.body]!;
    let before: Map<number, IAutoMovieStagedCurve> | undefined;
    const kept: IAutoMovieResolvedPieces["coordinates"] = one.coordinates.map(
      (curve, coordinate): IAutoMovieStagedCurve | null => {
        if (curve === null) return null;
        const { least, most } = rig.coordinates[coordinate]!;
        const limited: IAutoMovieStagedCurve = keepRange(
          curve, least, most, prescribedAt(timed, one.body, coordinate), stopSlack(rig, coordinate, staging.staging.tolerance),
        );
        if (limited !== curve && stopped !== undefined)
          (before ??= new Map()).set(coordinate, curve);
        return limited;
      },
    );
    if (before !== undefined) stopped!(one.body, before);
    return { ...one, coordinates: kept };
  });
}
