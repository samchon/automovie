import type { IAutoMovieCompilerJobRequest } from "../../session";
import { copiedBuffers } from "./copiedBuffers";

/**
 * Reserve what a detached finding graph takes before it is copied.
 *
 * An accessor of the caller is read by the copy alone. What such a one hands over is
 * therefore reserved right after the copy, and everything else before it.
 */
export function publicationCopies(trial: IAutoMovieCompilerJobRequest.ITrial) {
  const releases: (() => void)[] = [];
  return {
    trial,
    clone<T extends object>(value: T): T {
      trial.debit("operations");
      let accessors = false;
      const before = measure(value, trial, () => {
        accessors = true;
      });
      trial.debit("operations", before.payload);
      trial.debit("traversed", before.payload);
      const size = 8 * before.slots + before.payload;
      trial.checkpoint?.("copying a finding", size);
      const release = trial.reserve(size);
      let result: T;
      try {
        result = structuredClone(value);
      } catch (error) {
        release();
        throw error;
      }
      releases.push(release);
      if (accessors) {
        const after = measure(result, trial);
        const payload = Math.max(0, after.payload - before.payload);
        trial.debit("operations", payload);
        trial.debit("traversed", payload);
        const added = 8 * Math.max(0, after.slots - before.slots) + payload;
        trial.checkpoint?.("copying a finding", added);
        releases.push(trial.reserve(added));
      }
      return result;
    },
    [Symbol.dispose](): void {
      for (const release of releases) release();
    },
  };
}

/** Count the visible slots and the distinct buffer bytes of a graph. */
function measure(
  item: object,
  trial: IAutoMovieCompilerJobRequest.ITrial,
  onAccessor?: () => void,
): { readonly slots: number; readonly payload: number } {
  let slots = 0;
  let payload = 0;
  const buffers = copiedBuffers(item, trial, (count) => {
    slots = count;
  }, onAccessor);
  for (const buffer of buffers) payload += buffer.byteLength;
  return { slots, payload };
}
