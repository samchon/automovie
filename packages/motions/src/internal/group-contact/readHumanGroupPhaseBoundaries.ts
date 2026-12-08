import type { IAutoMovieMotionInterval } from "@automovie/interface";

import type { IHumanGroupPlaced } from "./IHumanGroupPlaced";

/**
 * The instants that cut a participant pair's admission into phases.
 *
 * A pair whose members are neither articulated nor translated keeps one fixed
 * relative pose, so it has no phases and is checked once.
 *
 * @param left One member's placement.
 * @param right The other member's placement.
 * @param edges The pair's own contact links.
 * @param first The group's first contact second.
 * @param last The group's last contact second.
 * @returns The distinct instants in ascending order: both ends, both members'
 *   interior curve keys and every link endpoint; `undefined` for a fixed pair.
 */
export function readHumanGroupPhaseBoundaries(
  left: Pick<IHumanGroupPlaced, "translation" | "articulation">,
  right: Pick<IHumanGroupPlaced, "translation" | "articulation">,
  edges: readonly IAutoMovieMotionInterval[],
  first: number,
  last: number,
): readonly number[] | undefined {
  if (
    left.articulation === undefined &&
    right.articulation === undefined &&
    left.translation.keys.length === 0 &&
    right.translation.keys.length === 0
  )
    return undefined;
  return [
    ...new Set([
      first,
      last,
      ...[
        ...left.translation.keys,
        ...right.translation.keys,
        ...(left.articulation?.keys ?? []),
        ...(right.articulation?.keys ?? []),
      ].filter((time: number): boolean => first < time && time < last),
      ...edges.flatMap(({ start, end }: IAutoMovieMotionInterval): number[] => [start, end]),
    ]),
  ].sort((x: number, y: number): number => x - y);
}
