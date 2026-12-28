import type { IAutoMovieStagedMotion } from "@automovie/interface";

import type { ITimed } from "../leg-solving/ITimed";

/** What folding could omit in an accepted leg, by id until the final body order is known. */
export function unreadParts(
  { staging, schedule, demand }: Pick<ITimed, "staging" | "schedule" | "demand">,
  begin: number,
  finish: number,
): readonly unreadParts.IPart[] {
  if (!demand) return [];
  const roots = new Set<number>();
  const coordinates = new Map<number, Set<number>>();
  for (const { unknown } of demand.unknowns) {
    const { body, root } = unknown;
    if (root) roots.add(body);
    let read = coordinates.get(body);
    if (read === undefined) coordinates.set(body, read = new Set());
    for (const coordinate of unknown.coordinates) read.add(coordinate);
  }
  const parts: unreadParts.IPart[] = [];
  for (const [body, { id, rig, from, to }] of staging.bodies.entries()) {
    const start: number = Math.max(begin, schedule.seconds[from]!);
    const end: number = Math.min(finish, schedule.seconds[to]!);
    if (start >= end) continue;
    const root: boolean = !roots.has(body);
    const read = coordinates.get(body);
    const missing = [...rig.coordinates.keys()].filter((index) => !read?.has(index));
    if (root || missing.length)
      parts.push({ id, root, coordinates: Int32Array.from(missing), interval: { start, end } });
  }
  return parts;
}

export declare namespace unreadParts {
  /** Body numbers can change at a choice, but the declared id survives. */
  export interface IPart extends Omit<IAutoMovieStagedMotion.IUnread, "body"> {
    readonly id: string;
  }
}

/** Attach coverage without changing the digest of the stored curves. */
export function markUnread(
  motion: IAutoMovieStagedMotion,
  parts: readonly unreadParts.IPart[],
): IAutoMovieStagedMotion {
  if (!parts.length) return motion;
  const numbers = new Map(motion.bodies.map(({ id }, number) => [id, number]));
  const unread = parts.flatMap(({ id, ...part }) => {
    const body = numbers.get(id);
    return body === undefined ? [] : [{ body, ...part }];
  });
  return unread.length ? { ...motion, unread } : motion;
}
