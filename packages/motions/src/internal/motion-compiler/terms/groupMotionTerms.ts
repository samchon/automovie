import { AutoMovieCoreDependency } from "@automovie/core";

import type { IMotionHeldGroup } from "./IMotionHeldGroup";
import type { IMotionHold } from "./IMotionHold";

/**
 * Group the bodies that contacts hold together, for as long as they do.
 *
 * MuJoCo forms its islands so (`engine_island.c`, `unionContactTrees`): each
 * contact joins the two moving trees it touches, and a static body joins
 * nothing. A chair that only stands there is an obstacle; a chair someone
 * pushes belongs to the group.
 *
 * @param moving Subjects of every performer and every prop the film moves.
 * @param holds What holds them, in any order.
 * @returns The groups of two or more, by the second each forms and then by
 *   their first member. A group whose members stay the same is one group,
 *   whichever contacts hold it.
 */
export function groupMotionTerms(
  moving: readonly string[],
  holds: readonly IMotionHold[],
): readonly IMotionHeldGroup[] {
  const nodes: ReadonlyMap<string, number> = new Map(
    moving.map((subject: string, at: number): [string, number] => [subject, at]),
  );
  const links: {
    readonly start: number;
    readonly end: number;
    readonly ends: readonly [number, number];
  }[] = [];
  for (const { performer, others, start, end } of holds)
    for (const other of others) {
      const body: number | undefined = nodes.get(other);
      if (body !== undefined && other !== performer)
        links.push({ start, end, ends: [nodes.get(performer)!, body] });
    }

  // Membership changes only where a contact begins or ends, and a contact
  // holds at both of its ends. So read it at each such second and between two.
  const seconds: readonly number[] = [
    ...new Set(links.flatMap(({ start, end }): number[] => [start, end])),
  ].sort((a: number, b: number): number => a - b);
  const groups: { members: readonly string[]; start: number; end: number }[] = [];
  let before: ReadonlyMap<string, (typeof groups)[number]> = new Map();
  for (const [at, second] of seconds.entries())
    for (const until of [second, seconds[at + 1]]) {
      if (until === undefined) continue;
      const now: Map<string, (typeof groups)[number]> = new Map();
      const least: readonly number[] = AutoMovieCoreDependency.group(
        moving.length,
        links
          .filter(({ start, end }): boolean => start <= second && until <= end)
          .map(({ ends }): readonly [number, number] => ends),
      );
      // The places of each label, labels in the order they first appear.
      const labelled: Map<number, number[]> = new Map();
      for (const [place, label] of least.entries()) {
        const list: number[] | undefined = labelled.get(label);
        if (list === undefined) labelled.set(label, [place]);
        else list.push(place);
      }
      for (const places of labelled.values()) {
        if (places.length === 1) continue;
        const key: string = places.join(",");
        const group: (typeof groups)[number] = before.get(key) ?? {
          members: places.map((place: number): string => moving[place]!),
          start: second,
          end: until,
        };
        if (!before.has(key)) groups.push(group);
        group.end = until;
        now.set(key, group);
      }
      before = now;
    }
  return groups;
}
