import type {
  IAutoMovieResolvedPieces,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import { AutoMovieKinematicsCoordinateTolerance } from "../../services/AutoMovieKinematicsCoordinateTolerance";
import { activeAt } from "../frame-moving/activeAt";
import type { ITimed } from "../leg-solving/ITimed";
import { keepRange } from "./keepRange";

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
  stopped?: (body: number, curves: ReadonlyMap<number, IAutoMovieStagedCurve>) => void,
): readonly IAutoMovieResolvedPieces[] {
  const { staging, reads, schedule } = timed;
  return pieces.map((one): IAutoMovieResolvedPieces => {
    const { rig } = staging.bodies[one.body]!;
    let before: Map<number, IAutoMovieStagedCurve> | undefined;
    const kept: IAutoMovieResolvedPieces["coordinates"] = one.coordinates.map(
      (curve, coordinate): IAutoMovieStagedCurve | null => {
        if (curve === null) return null;
        const { least, most } = rig.coordinates[coordinate]!;
        const reading: Int32Array = reads.bodies[one.body]!.coordinates[coordinate]!;
        const prescribed = (second: number): boolean =>
          activeAt(staging, schedule.seconds, second).some((number) => {
            if (!reading.includes(number)) return false;
            const { statement, coordinates } = staging.statements[number]!;
            // A relation may name a coordinate for approach timing alone.
            return statement.type !== "relation" && coordinates.some((use) =>
              use.body === one.body && use.coordinates.includes(coordinate),
            );
          });
        // Playback resolves a millionth of a joint unit. Allow roundoff at a
        // stop so the two sides of a shared knot come to rest together.
        const allowance: number = AutoMovieKinematicsCoordinateTolerance.allowance({
          rig, coordinate, tolerance: staging.staging.tolerance,
        });
        const limited: IAutoMovieStagedCurve = keepRange(curve, least, most, prescribed, Math.min(1e-6, allowance));
        if (limited !== curve && stopped !== undefined)
          (before ??= new Map()).set(coordinate, curve);
        return limited;
      },
    );
    if (before !== undefined) stopped!(one.body, before);
    return { ...one, coordinates: kept };
  });
}
