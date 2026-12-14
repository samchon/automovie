import type { IRange } from "./IRange";

/* Visit lower bounds first, with a group's first step breaking a tie. */
export function compareGroups(a: IRange, b: IRange): number {
  return a.bound - b.bound || a.first - b.first;
}
