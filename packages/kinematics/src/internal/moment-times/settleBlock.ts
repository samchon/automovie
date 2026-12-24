import { AutoMovieGeometryDependency } from "@automovie/geometry";

import type { IMomentBlock } from "./IMomentBlock";
import type { IMomentEdge } from "./IMomentEdge";
import type { IMomentGiving } from "./IMomentGiving";
import { leastGiving } from "./leastGiving";

/**
 * Give one block the times with the least greatest miss of its wishes.
 *
 * An edge without room lies on a ring that asks for exactly nothing when a chain of
 * such edges leads back. Then its duration is the same in every answer, so the sets on
 * the ring are joined. The rooms along a ring add up to 0 and none is below minus the
 * slack, so none is above the slack times the number of sets.
 *
 * @param edges Edges of the whole network.
 * @param before Seconds of all sets, which meet every bound.
 * @param after Seconds of all sets, written in place for this block. That of its root
 *   is already written.
 * @returns Pairs of sets at a decided distance, or `null` when the seconds are too large
 *   to be told apart within the slack.
 */
export function settleBlock(
  block: IMomentBlock,
  edges: readonly IMomentEdge[],
  before: Float64Array,
  after: Float64Array,
  slack: number,
): readonly (readonly [number, number])[] | null {
  const members: number[] = [
    ...new Set(block.edges.flatMap((index: number): number[] => [edges[index].from, edges[index].to])),
  ];
  const names: ReadonlyMap<number, number> = new Map(
    members.map((member: number, name: number): [number, number] => [
      member,
      name,
    ]),
  );
  const inner: IMomentEdge[] = block.edges.map(
    (index: number): IMomentEdge => ({
      ...edges[index],
      from: names.get(edges[index].from) as number,
      to: names.get(edges[index].to) as number,
    }),
  );
  const times: Float64Array = Float64Array.from(
    members,
    (member: number): number => before[member],
  );
  const links: [number, number][] = [];
  if (inner.some(({ share }: IMomentEdge): boolean => share > 0)) {
    const { giving, fine }: IMomentGiving = leastGiving(inner, times, slack);
    if (!fine || giving === Infinity) return null;
    const tight: number[][] = members.map((): number[] => []);
    for (const { from, to, least, share } of inner)
      if (
        times[to] - times[from] - least + giving * share <=
        members.length * slack
      )
        tight[to].push(from);
    AutoMovieGeometryDependency.couple(tight).forEach(
      (first: number, name: number): void => {
        if (first !== name) links.push([members[first], members[name]]);
      },
    );
  }
  const moved: number = after[block.root] -
    times[names.get(block.root) as number];
  members.forEach((member: number, name: number): void => {
    if (member !== block.root) after[member] = times[name] + moved;
  });
  return links;
}
