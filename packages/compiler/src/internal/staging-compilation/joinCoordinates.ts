import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import type { ITimed } from "./ITimed";
import { findPieces } from "./findPieces";
import { looseLinks } from "./looseLinks";
import { standCurve } from "./standCurve";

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
    looseLinks(rig).flatMap((link) =>
      Array.from(
        { length: rig.links[link]!.count },
        (_, index) => rig.links[link]!.first + index,
      ),
    ),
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
