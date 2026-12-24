import type { IMomentEdge } from "./IMomentEdge";
import type { IMomentState } from "./IMomentState";

/** A bound between two moments as one between their sets. */
export function momentEdge(
  { set, shift }: IMomentState,
  tail: number,
  head: number,
  least: number,
  share: number,
  duration: number,
): IMomentEdge {
  return {
    from: set[tail],
    to: set[head],
    least: least + shift[tail] - shift[head],
    share,
    duration,
    tail,
    head,
  };
}
