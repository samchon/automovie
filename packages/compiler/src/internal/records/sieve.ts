import type { ISieve } from "./ISieve";
import type { ISieved } from "./ISieved";

/**
 * The queue of answers that may be dropped. New ones enter at one end. A hand goes
 * from the oldest to the newest, passes over an answer that was asked for since it
 * last came by, and drops the first one that was not.
 *
 * @reference [SIEVE (Zhang et al., NSDI 2024)](https://www.usenix.org/conference/nsdi24/presentation/zhang-yazhuo):
 *   single-hand FIFO eviction with visited bits.
 */
export const sieve = {
  /** Put an answer at the newest end. */
  insert<Entry extends ISieved<Entry>>(queue: ISieve<Entry>, entry: Entry): void {
    if (entry.queued) return;
    entry.queued = true;
    entry.visited = false;
    entry.newer = undefined;
    entry.older = queue.newest;
    if (queue.newest) queue.newest.newer = entry;
    else queue.oldest = entry;
    queue.newest = entry;
    ++queue.queued;
  },

  /** Take an answer out. The hand moves on if it stood there. */
  remove<Entry extends ISieved<Entry>>(queue: ISieve<Entry>, entry: Entry): void {
    if (!entry.queued) return;
    if (queue.hand === entry) queue.hand = entry.newer;
    if (entry.newer) entry.newer.older = entry.older;
    else queue.newest = entry.older;
    if (entry.older) entry.older.newer = entry.newer;
    else queue.oldest = entry.newer;
    entry.newer = undefined;
    entry.older = undefined;
    entry.queued = false;
    --queue.queued;
  },

  /** Take out the next answer to drop. After one full turn every mark is gone, so the second one finds it. */
  next<Entry extends ISieved<Entry>>(queue: ISieve<Entry>): Entry | undefined {
    let entry: Entry | undefined = queue.hand ?? queue.oldest;
    while (entry?.visited) {
      entry.visited = false;
      entry = entry.newer ?? queue.oldest;
    }
    if (!entry) return undefined;
    queue.hand = entry;
    sieve.remove(queue, entry);
    return entry;
  },
};
