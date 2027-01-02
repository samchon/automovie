import { ImportFault } from "../../fault/ImportFault";

/** Validate an accessor once per import and share its owned times only within one take. */
export function prepareAnimationClock<Key>(
  decode: (key: Key, path: string) => number[],
): (key: Key, path: string, take: number) => number[] {
  const decoded = new Map<Key, number[] | ((at: string) => ImportFault)>();
  const owners: Map<Key, number> = new Map();
  return (key: Key, path: string, take: number): number[] => {
    let times = decoded.get(key);
    if (typeof times === "function") throw times(path);
    if (times === undefined) {
      try {
        times = decode(key, path);
      } catch (error) {
        if (error instanceof ImportFault) {
          // A bad link belongs to each sampler. A broken sparse index belongs
          // to the same accessor no matter which sampler reached it.
          const { path: origin, reason } = error;
          decoded.set(key, (at) => new ImportFault(origin === path ? at : origin, reason));
        }
        throw error;
      }
    } else if (owners.get(key) === take) return times;
    else times = times.slice();
    // Takes are read in source order before any caller can mutate the result.
    owners.set(key, take);
    decoded.set(key, times);
    return times;
  };
}
