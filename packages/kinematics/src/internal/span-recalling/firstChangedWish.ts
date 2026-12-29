import type {
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedStatement,
} from "@automovie/interface";

import type { IReplay } from "./IReplay";
import { sameInput } from "./sameInput";

/**
 * The first second at which a solve can see an edit, on either side of the seam.
 *
 * A hold consults coordinate wishes at both ends. At the initial boundary its
 * posture also depends on the next moment. A stored value can reach back from
 * a later moment. A relation whose only change is the transform of its frames
 * becomes visible no earlier than its own start and moments. Keep changes to
 * the clock, the selection or the rest of the plan out of this shortcut altogether.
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
    if (statement.type !== former.type || one.from < 0 || statement.id !== former.id)
      return -Infinity;
    if (statement.type === "relation" && former.type === "relation") {
      if (
        one.to < 0 ||
        !sameInput(withoutFrames(fields), withoutFrames(wasRead)) ||
        !sameInput(withoutRelationFrames(statement), withoutRelationFrames(former)) ||
        !sameFrameTopology(wasRead.frames, fields.frames)
      )
        return -Infinity;
      let first: number = seconds[one.from]!;
      for (const moment of one.moments)
        first = Math.min(first, seconds[moment] ?? -Infinity);
      for (const cut of one.cuts)
        first = Math.min(first, seconds[cut] ?? -Infinity);
      change = Math.min(change, first);
      continue;
    }
    if ((statement.type !== "goal" && statement.type !== "keys") ||
      !sameInput(fields, wasRead)) return -Infinity;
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

function withoutFrames(
  fields: Omit<IAutoMovieResolvedStatement, "statement">,
): Omit<IAutoMovieResolvedStatement, "statement" | "frames"> {
  const { frames: _frames, ...rest } = fields;
  return rest;
}

function withoutRelationFrames(
  statement: Extract<IAutoMovieResolvedStatement["statement"], { readonly type: "relation" }>,
) {
  const { a: _a, b: _b, ...rest } = statement;
  return rest;
}

/** Whether two frame lists preserve every body, link, site, surface and derivation topology. */
function sameFrameTopology(
  a: readonly IAutoMovieResolvedFrame[],
  b: readonly IAutoMovieResolvedFrame[],
): boolean {
  if (a.length !== b.length) return false;
  for (let i: number = 0; i < a.length; ++i) {
    const left: IAutoMovieResolvedFrame = a[i]!;
    const right: IAutoMovieResolvedFrame = b[i]!;
    if (left.type !== right.type) return false;
    if (left.type === "derived" && right.type === "derived") {
      const { of: leftOf, ...leftMeta } = left;
      const { of: rightOf, ...rightMeta } = right;
      if (!sameInput(leftMeta, rightMeta) || !sameFrameTopology(leftOf, rightOf))
        return false;
    } else if (left.type === "fixed" && right.type === "fixed") {
      const { transform: _lt, ...leftMeta } = left;
      const { transform: _rt, ...rightMeta } = right;
      if (!sameInput(leftMeta, rightMeta)) return false;
    } else if (!sameInput(left, right)) {
      return false;
    }
  }
  return true;
}
