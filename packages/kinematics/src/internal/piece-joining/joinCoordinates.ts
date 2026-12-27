import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import { standCurve } from "../curve-writing/standCurve";
import type { ITimed } from "../leg-solving/ITimed";
import { looseCoordinates } from "../loose-running/looseCoordinates";
import { findPieces } from "../pose-joining/findPieces";

/**
 * The joints of a body over a time in which its holder may change.
 *
 * The simulation reads where they stand at the begin, and which of them move at all.
 */
export function joinCoordinates(
  { staging }: Pick<ITimed, "staging">,
  pieces: readonly IAutoMovieResolvedPieces[],
  body: number,
  { start, end }: IAutoMovieMotionInterval,
): Pick<IAutoMovieResolvedPieces, "coordinates" | "still"> {
  const { rig } = staging.bodies[body]!;
  const still: Float64Array = Float64Array.from(
    rig.coordinates,
    ({ rest }) => rest,
  );
  const first: IAutoMovieResolvedPieces | null = findPieces(
    pieces,
    body,
    start,
    "right",
  );
  if (first === null)
    return { coordinates: rig.coordinates.map(() => null), still };
  const others: readonly IAutoMovieResolvedPieces[] = pieces.filter(
    (one) => one !== first && one.body === body && one.interval.start < end && start < one.interval.end,
  );
  const loose: ReadonlySet<number> = new Set(
    looseCoordinates(staging.bodies[body]!),
  );
  const coordinates: readonly (IAutoMovieStagedCurve | null)[] = rig.coordinates.map(
    (_, coordinate) => {
      if (loose.has(coordinate)) return null;
      still[coordinate] = first.still[coordinate]!;
      const curve: IAutoMovieStagedCurve | null = first.coordinates[coordinate]!;
      if (curve !== null) return curve;
      const changes: boolean = others.some(
        (one) => one.coordinates[coordinate] !== null || one.still[coordinate] !== still[coordinate],
      );
      return changes
        ? standCurve("scalar", [still[coordinate]!], { start, end })
        : null;
    },
  );
  return { coordinates, still };
}
