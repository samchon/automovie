import type { IStorageLimit } from "../production/IStorageLimit";
import type { IPageArchiveTrimmer } from "./IPageArchiveTrimmer";
import { trimPageArchives } from "./trimPageArchives";

/**
 * Trim the stored archives of a production only when they can pass their limit.
 *
 * A trim lists every stored file. The first stored archive starts one, and the next begins when
 * the bytes that it kept and those stored since pass the limit. What another process stores and
 * what grows too old is found by the trim at the close.
 *
 * Trims run one behind the other. A failed one is told and only leaves too much.
 */
export function createPageArchiveTrimmer(
  root: string,
  limit: IStorageLimit,
  list: () => Promise<{ readonly kept: number }> = () => trimPageArchives(
    root,
    limit,
  ),
): IPageArchiveTrimmer {
  /** Bytes that the last trim kept, or null before one has ended well. */
  let kept: number | null = null;
  let since: number = 0;
  let running: Promise<void> = Promise.resolve();
  let scheduled: boolean = false;
  const trim = (): Promise<void> => {
    // A listing already queued sees all writes up to the moment it starts.
    if (scheduled) return running;
    scheduled = true;
    running = running.then(async (): Promise<void> => {
      // What is stored while the files are listed counts for the next trim too.
      scheduled = false;
      const before: number = since;
      since = 0;
      kept = null;
      try {
        ({ kept } = await list());
      } catch (error) {
        since += before;
        console.error(
          "The archive cache was not trimmed:",
          error instanceof Error ? error.message : String(error),
        );
      }
    });
    return running;
  };
  return {
    stored(bytes: number): Promise<void> {
      since += bytes;
      const isWithin: boolean = kept !== null &&
        (limit.maximumBytes === null || kept + since <= limit.maximumBytes);
      return isWithin ? running : trim();
    },
    close: (): Promise<void> => (since > 0 ? trim() : running),
  };
}
