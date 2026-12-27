import type { IAutoMovieStagedMotion } from "@automovie/interface";

/** Recover the named moment after subtracting a delay, without merging two close moments. */
export function delayClock(
  motion: Pick<IAutoMovieStagedMotion, "instants" | "events">,
): (second: number, ago: number) => number {
  let known: number[] | undefined;
  return (second, ago) => {
    if (second === ago || !Number.isFinite(ago)) return ago;
    if (!known) {
      const times = new Set<number>();
      for (const instant of motion.instants)
        if (instant.second !== null) times.add(instant.second);
      for (const event of motion.events) times.add(event.second);
      known = [...times].sort((a, b) => a - b);
    }
    const radius = 4 * Number.EPSILON * Math.max(1, Math.abs(second));
    let low = 0;
    let high = known.length;
    while (low < high) {
      const middle = (low + high) >>> 1;
      if (ago - known[middle]! > radius) low = middle + 1;
      else high = middle;
    }
    const time = known[low];
    return time !== undefined && time - ago <= radius &&
      (low + 1 === known.length || known[low + 1]! - ago > radius)
      ? time
      : ago;
  };
}
