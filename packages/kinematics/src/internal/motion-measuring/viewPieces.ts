import type {
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedStaging,
  IAutoMovieStagedMotion,
} from "@automovie/interface";

import { partedDuring } from "../staged-motion/partedDuring";
import { prepareStatementNumbers } from "./prepareStatementNumbers";

/**
 * See the curves of a motion as the pieces of its bodies, one entry for each placement.
 *
 * The arrays are those of the motion. A holder is named by the number of its relation in
 * the staging, and by -1 where the staging has none, which no motion of it does.
 */
export function viewPieces(
  staging: IAutoMovieResolvedStaging,
  motion: IAutoMovieStagedMotion,
  statementAt = prepareStatementNumbers(staging),
  holderAt?: (relation: number) => number,
): readonly IAutoMovieResolvedPieces[] {
  const holders: number[] = [];
  const holder = (relation: number): number =>
    (holders[relation] ??= holderAt?.(relation) ?? statementAt(motion.relations[relation]!.statement));
  return motion.bodies.flatMap((body, number) => {
    const coordinates = Array.from(body.coordinates, (curve) => (curve < 0
      ? null
      : motion.curves[curve]!));
    return body.placements.map((placement) => {
      const parted = partedDuring(body, placement);
      return {
        body: number,
        interval: placement.interval,
        get holder(): number {
          return placement.type === "held" ? holder(placement.relation) : -1;
        },
        place: motion.curves[placement.place]!,
        attitude: motion.curves[placement.attitude]!,
        coordinates,
        still: body.still,
        ...(parted.length > 0 && {
          parted: parted.map(({ link, place, attitude }) => ({
            link,
            place: motion.curves[place]!,
            attitude: motion.curves[attitude]!,
          })),
        }),
      };
    });
  });
}
