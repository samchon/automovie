import type { IAutoMovieResolvedStatement } from "@automovie/interface";

import type { IReplay } from "./IReplay";
import { sameInput } from "./sameInput";

/**
 * The first second at which a solve can see an edit, on either side of the seam.
 *
 * A hold consults coordinate wishes at both ends. At the initial boundary its
 * posture also depends on the next moment. A stored value can reach back from
 * a later moment. Keep changes to the clock, the selection or the rest of the
 * plan out of this shortcut altogether.
 */
export function firstChangedWish(
  was: IReplay.IGround,
  now: IReplay.IGround,
): number {
  if (was === now) return Infinity;
  const { staging: old, ...left } = was;
  const { staging: next, ...right } = now;
  if (
    old.statements.length !== next.statements.length ||
    !sameInput(left, right)
  )
    return -Infinity;
  const { statements: previous, staging: declaration, ...before } = old;
  const { statements: current, staging: edited, ...after } = next;
  const { statements: _old, ...rules } = declaration;
  const { statements: _new, ...other } = edited;
  if (!sameInput(rules, other) || !sameInput(before, after)) return -Infinity;

  const { seconds } = now.schedule;
  let change: number = Infinity;
  let posture: number = Infinity;
  for (const [number, one] of current.entries()) {
    const prior: IAutoMovieResolvedStatement = previous[number]!;
    if (sameInput(prior, one)) continue;
    const { statement, ...fields } = one;
    const { statement: former, ...wasRead } = prior;
    if ((statement.type !== "goal" && statement.type !== "keys") ||
      statement.type !== former.type || !sameInput(fields, wasRead) ||
      one.from < 0 || statement.id !== former.id) return -Infinity;
    let first: number = seconds[one.from]!;
    for (const moment of one.moments)
      first =
      Math.min(first, seconds[moment] ?? -Infinity);
    change = Math.min(change, first);
    for (const wish of [statement, former])
      if (
        wish.type === "keys" ||
        (wish.type === "goal" &&
        wish.aim.type === "measure" &&
        wish.aim.measure.type === "coordinate")
      )
        posture = Math.min(posture, first);
  }
  if (change === Infinity) return Infinity;
  if (posture < Infinity) {
    const adjacent: number = seconds.reduce(
      (at, second) => second > seconds[0]! ? Math.min(at, second) : at,
      Infinity,
    );
    if (posture <= adjacent) return -Infinity;
    for (const one of current)
      if (one.statement.type === "relation" && seconds[one.to]! >= posture)
        change = Math.min(change, seconds[one.from] ?? -Infinity);
  }
  // Crossed, forward and cyclic reads must give the same cut in any declaration order.
  const reads: { from: number; at: number }[] = [];
  for (const [number, read] of now.reads.statements.entries()) {
    const from: number = seconds[current[number]!.from] ?? -Infinity;
    for (const { moment } of read.values) {
      const at: number = seconds[moment] ?? Infinity;
      if (at > from) reads.push({ from, at });
    }
  }
  reads.sort((a, b) => b.at - a.at);
  for (const { from, at } of reads) {
    if (at < change) break;
    change = Math.min(from, change);
  }
  return change;
}
