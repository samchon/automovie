import type { IAutoMovieWorkObserver } from "@automovie/interface";
import assert from "node:assert/strict";

/** Record one trial independently of Film's readers and caches. */
export function recordFilmWork() {
  const counts = {
    operations: 0, traversed: 0, dependencies: 0, attempts: 0,
    renewals: 0, boundaries: 0, live: 0, peak: 0,
  };
  const observer: IAutoMovieWorkObserver = {
    debit(resource, count = 1): void {
      assert.ok(Number.isSafeInteger(count) && count >= 0);
      counts[resource] += count;
    },
    reserve(bytes): () => void {
      assert.ok(Number.isSafeInteger(bytes) && bytes >= 0);
      counts.live += bytes;
      counts.peak = Math.max(counts.peak, counts.live);
      let live: boolean = true;
      return (): void => {
        assert.ok(live);
        live = false;
        counts.live -= bytes;
      };
    },
  };
  return { observer, counts };
}
