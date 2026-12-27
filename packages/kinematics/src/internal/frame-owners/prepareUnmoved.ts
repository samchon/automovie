import type {
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";

import { borneBodies } from "./borneBodies";

/**
 * Prepare to tell whether some bodies and all that bear them move as they did in another movement of the same staging.
 *
 * Pieces are told apart by which one they are. Whoever changes one makes a new one, so what stands is known
 * without a look at its curves.
 */
export function prepareUnmoved(
  staging: IAutoMovieResolvedStaging,
  before: readonly IAutoMovieResolvedPieces[],
  now: readonly IAutoMovieResolvedPieces[],
): (named: Iterable<number>) => boolean {
  if (before === now) return () => true;
  let both: readonly [IByBody, IByBody] | undefined;
  return (named) => {
    both ??= [listByBody(staging, before), listByBody(staging, now)];
    const [were, are]: readonly [IByBody, IByBody] = both;
    return [...borneBodies(staging, now, named)].every((
      body: number,
    ): boolean =>
      were[body]!.length === are[body]!.length && were[body]!.every((
        one,
        index,
      ) => one === are[body]![index]));
  };
}

type IByBody = readonly (readonly IAutoMovieResolvedPieces[])[];

function listByBody(
  { bodies }: IAutoMovieResolvedStaging,
  pieces: readonly IAutoMovieResolvedPieces[],
): IByBody {
  const own: IAutoMovieResolvedPieces[][] = bodies.map(
    (): IAutoMovieResolvedPieces[] => [],
  );
  for (const one of pieces) own[one.body]!.push(one);
  return own;
}
