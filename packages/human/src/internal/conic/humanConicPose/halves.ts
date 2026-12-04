import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { share } from "./share";
import { angles } from "./angles";

export function halves(
  reference: readonly AutoMovieVector3Tuple[],
  given: number[],
  posed: readonly AutoMovieVector3Tuple[],
): number[] {
  const [from, to]: number[][] = [angles(reference), angles(posed)];
  const out: number[] = given.map((half: number, i: number): number =>
    from![i] === to![i] ? half : (half * share(from![i]!)) / share(to![i]!),
  );
  return out.every((half: number, i: number): boolean => half === given[i])
    ? given
    : out;
}
