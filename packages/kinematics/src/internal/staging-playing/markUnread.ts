import type { IAutoMovieStagedMotion } from "@automovie/interface";

import type { unreadParts } from "./unreadParts";

/** Attach coverage without changing the digest of the stored curves. */
export function markUnread(
  motion: IAutoMovieStagedMotion,
  parts: readonly unreadParts.IPart[],
): IAutoMovieStagedMotion {
  if (!parts.length) return motion;
  const numbers = new Map(motion.bodies.map(({ id }, number) => [id, number]));
  const unread: IAutoMovieStagedMotion.IUnread[] = [];
  const lastByBody: Map<number, number> = new Map();
  for (let i: number = 0; i < parts.length; ++i) {
    const { id, root, coordinates, interval } = parts[i]!;
    const body = numbers.get(id);
    if (body === undefined) continue;
    const prevIndex: number | undefined = lastByBody.get(body);
    if (prevIndex !== undefined) {
      const prev: IAutoMovieStagedMotion.IUnread = unread[prevIndex]!;
      if (
        prev.interval.end === interval.start &&
        prev.root === root &&
        sameCoordinates(prev.coordinates, coordinates)
      ) {
        unread[prevIndex] = {
          ...prev,
          interval: { start: prev.interval.start, end: interval.end },
        };
        continue;
      }
    }
    lastByBody.set(body, unread.length);
    unread.push({ body, root, coordinates, interval });
  }
  return unread.length ? { ...motion, unread } : motion;
}

function sameCoordinates(a: Int32Array, b: Int32Array): boolean {
  if (a === b) return true;
  if (a.length !== b.length) return false;
  for (let i: number = 0; i < a.length; ++i)
    if (a[i] !== b[i]) return false;
  return true;
}
