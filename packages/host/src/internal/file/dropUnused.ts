import type { IStorageLimit } from "../production/IStorageLimit";
import type { IDropped } from "./IDropped";

/**
 * Bring stored entries within a limit.
 *
 * Those whose last use is too long ago go first, then those unused for longest
 * until the rest fits. An entry that cannot be dropped stays, also when the
 * limit is then exceeded.
 *
 * @param now The present time, in milliseconds since 1970.
 * @param drop Removes one entry and tells whether it is gone. It answers false
 *   for an entry in use.
 */
export async function dropUnused<
  T extends { readonly bytes: number; readonly usedAt: number },
>(
  entries: readonly T[],
  limit: IStorageLimit,
  now: number,
  drop: (entry: T) => Promise<boolean>,
): Promise<IDropped<T>> {
  let total: number = entries.reduce(
    (sum: number, { bytes }: T): number => sum + bytes,
    0,
  );
  const maximumBytes: number = limit.maximumBytes ?? Infinity;
  const maximumAge: number = (limit.maximumDays ?? Infinity) * DAY;
  const dropped: T[] = [];
  const inUse: T[] = [];
  for (const entry of [...entries].sort(
    (a: T, b: T): number => a.usedAt - b.usedAt,
  )) {
    if (total <= maximumBytes && now - entry.usedAt <= maximumAge) break;
    if (await drop(entry)) {
      dropped.push(entry);
      total -= entry.bytes;
    } else inUse.push(entry);
  }
  return { dropped, inUse };
}

/** Milliseconds of a day. */
const DAY: number = 24 * 60 * 60_000;
