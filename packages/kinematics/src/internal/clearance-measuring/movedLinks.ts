import type {
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedPartedPieces,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedStaging,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import { frameParts } from "../motion-measuring/frameParts";
import { linkChain } from "../motion-measuring/linkChain";
import { equalCurves } from "../staged-motion/equalCurves";
import { equalNumbers } from "../staged-motion/equalNumbers";

/**
 * Tell whether a link moves otherwise in one movement than in another one of the same staging.
 *
 * It does when a joint above it or its root does, or the link that holds that root. The numbers
 * themselves are compared, so a link that stands still in both by the same numbers has not moved.
 *
 * @param before The earlier movement, or `null` when there is none and every link counts as moved.
 */
export function movedLinks(
  { bodies, statements }: IAutoMovieResolvedStaging,
  before: readonly IAutoMovieResolvedPieces[] | null,
  after: readonly IAutoMovieResolvedPieces[],
): (body: number, link: number) => boolean {
  if (before === null) return () => true;
  if (before === after) return () => false;
  const entries: readonly (readonly [readonly IAutoMovieResolvedPieces[], readonly IAutoMovieResolvedPieces[]])[] = bodies.map(
    (_, body) => [
      before.filter((one) => one.body === body),
      after.filter((one) => one.body === body),
    ],
  );
  const known: Map<string, boolean> = new Map();
  const isMoved = (body: number, link: number): boolean => {
    const key: string = `${body}.${link}`;
    const found: boolean | undefined = known.get(key);
    if (found !== undefined) return found;
    // In a ring of bodies that hold each other nobody is asked twice.
    known.set(key, true);
    const answer: boolean = asks(body, link);
    known.set(key, answer);
    return answer;
  };
  return isMoved;

  function asks(body: number, link: number): boolean {
    const [ones, others] = entries[body]!;
    if (ones.length !== others.length) return true;
    const { rig } = bodies[body]!;
    const chain: readonly number[] = linkChain(rig, link);
    const partedOf = (
      one: IAutoMovieResolvedPieces,
    ): readonly IAutoMovieResolvedPartedPieces[] =>
      one.parted?.filter((own) => chain.includes(own.link)) ?? [];
    const isParted = (
      one: IAutoMovieResolvedPieces,
      other: IAutoMovieResolvedPieces,
    ): boolean => {
      const [own, before] = [partedOf(one), partedOf(other)];
      return (
        own.length !== before.length ||
        own.some(({ link: number, place, attitude }) => {
          const same = before.find((two) => two.link === number);
          return (
            !same ||
            !equalCurves(place, same.place) ||
            !equalCurves(attitude, same.attitude)
          );
        })
      );
    };
    const coordinates: readonly number[] = chain.flatMap(
      (one) => {
        const { count, first } = rig.links[one]!;
        return Array.from({ length: count }, (_, index) => first + index);
      },
    );
    return ones.some((one, index) => {
      const other: IAutoMovieResolvedPieces = others[index]!;
      if (one === other && one.holder < 0) return false;
      return (
        one.holder !== other.holder || one.interval.start !== other.interval.start || one.interval.end !== other.interval.end ||
        !isEqual(one.place, other.place) || !isEqual(one.attitude, other.attitude) || isParted(one, other) ||
        coordinates.some((coordinate) =>
          !isEqual(one.coordinates[coordinate]!, other.coordinates[coordinate]!) ||
          (one.coordinates[coordinate] === null && !equalNumbers(one.still.subarray(coordinate, coordinate + 1), other.still.subarray(coordinate, coordinate + 1)))) ||
        (one.holder >= 0 && holdersOf(statements[one.holder]!.frames.slice(0, 2), body).some((
          holder,
        ) => isMoved(holder.body, holder.link)))
      );
    });
  }
}

function isEqual(
  a: IAutoMovieStagedCurve | null,
  b: IAutoMovieStagedCurve | null,
): boolean {
  return a === null || b === null ? a === b : equalCurves(a, b);
}

/** The links of other bodies that the frames of a relation read. */
function holdersOf(
  frames: readonly IAutoMovieResolvedFrame[],
  body: number,
): readonly { readonly body: number; readonly link: number }[] {
  return frames.flatMap(frameParts).flatMap(
    (part) => (part.type === "fixed" && part.body >= 0 && part.body !== body
      ? [part]
      : []),
  );
}
