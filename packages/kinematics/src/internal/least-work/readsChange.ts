import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPart,
} from "@automovie/interface";

import type { IBodyChanges } from "./IBodyChanges";

/**
 * Tell whether something that an answer reads moves otherwise than before.
 *
 * A change that only touches a time counts, because the rate at that second is read too.
 *
 * @param reads Everything whose movement can change the answer.
 * @param times Every time whose state the answer reads.
 */
export function readsChange(
  changes: readonly IBodyChanges[],
  reads: readonly IAutoMovieResolvedPart.IUnknown[],
  times: readonly IAutoMovieMotionInterval[],
): boolean {
  const touches = (changed: readonly IAutoMovieMotionInterval[]): boolean =>
    changed.some((one: IAutoMovieMotionInterval): boolean =>
      times.some(
        ({ start, end }: IAutoMovieMotionInterval): boolean => one.start <= end && one.end >= start,
      ),
    );
  return reads.some((
    { body, root, coordinates }: IAutoMovieResolvedPart.IUnknown,
  ): boolean => {
    const own: IBodyChanges = changes[body]!;
    return (root && touches(own.root)) || coordinates.some((
      coordinate: number,
    ): boolean => touches(own.coordinates[coordinate]!));
  });
}
