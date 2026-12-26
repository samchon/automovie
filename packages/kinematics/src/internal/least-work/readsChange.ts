import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPart,
} from "@automovie/interface";

import type { IBodyChanges } from "./IBodyChanges";

/**
 * Tell whether something that an answer reads moves otherwise than before.
 *
 * A change that only touches a time counts unless the first interval reads
 * both ends from the inside and the changed piece lies entirely outside it.
 * An anchor can still read the opposite side of either end.
 *
 * @param reads Everything whose movement can change the answer.
 * @param times Every time whose state the answer reads.
 * @param inward Whether the body has the two inner sides the first interval reads.
 */
export function readsChange(
  changes: readonly IBodyChanges[],
  reads: readonly IAutoMovieResolvedPart.IUnknown[],
  times: readonly IAutoMovieMotionInterval[],
  inward?: (body: number) => boolean,
): boolean {
  const touches = (body: number, changed: readonly IAutoMovieMotionInterval[]): boolean =>
    changed.some((one: IAutoMovieMotionInterval): boolean =>
      times.some(({ start, end }, index) => {
        if (index === 0 && inward && one.start < one.end &&
            (one.start === end || one.end === start)) return !inward(body);
        return one.start <= end && one.end >= start;
      }),
    );
  return reads.some((
    { body, root, coordinates }: IAutoMovieResolvedPart.IUnknown,
  ): boolean => {
    const own: IBodyChanges = changes[body]!;
    return (root && touches(body, own.root)) || coordinates.some((
      coordinate: number,
    ): boolean => touches(body, own.coordinates[coordinate]!));
  });
}
