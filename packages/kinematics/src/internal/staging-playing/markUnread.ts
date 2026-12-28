import type { IAutoMovieStagedMotion } from "@automovie/interface";

import type { unreadParts } from "./unreadParts";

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
