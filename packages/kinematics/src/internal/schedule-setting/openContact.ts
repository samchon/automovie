import type { IAutoMovieResolvedStatement } from "@automovie/interface";

import type { ITimed } from "../leg-solving/ITimed";
import { approachOf } from "../target-solving/approachOf";
import type { IFreeContact } from "./IFreeContact";
import { listFree } from "./listFree";

/**
 * Tell between which moments a contact at a free second can lie.
 *
 * Who goes there leaves where the statement says so, or else at the last moment before the
 * contact at which something that moves the same bodies begins or ends. An addition is none of
 * these, because it lies over the way and leads nobody. The last arrival is a second and may lie
 * between two moments, so the first stated one behind it is taken. The target is then known a little
 * further than needed and never too short.
 *
 * @param statement Number of the goal or the relation, whose first moment is the contact.
 */
export function openContact(
  { staging, reads, schedule: { seconds } }: Pick<ITimed, "staging" | "reads" | "schedule">,
  statement: number,
): IFreeContact {
  const resolved: IAutoMovieResolvedStatement = staging.statements[statement]!;
  const { from: moment } = resolved;
  const met: number = seconds[moment]!;
  const free: ReadonlySet<number> = listFree(staging);

  const declaredFrom: number | null | undefined = approachOf(resolved)?.from;
  let from: number = declaredFrom ?? 0;
  if (declaredFrom === undefined || declaredFrom === null) {
    const movers: Set<number> = new Set();
    const may = reads.statements[statement]!.may;
    for (let i: number = 0; i < may.length; ++i) movers.add(may[i]!.body);
    let bestSecond: number = seconds[0]!;
    const consider = (candidate: number): void => {
      if (candidate === moment) return;
      const at: number = seconds[candidate]!;
      if (at < met && at > bestSecond) {
        from = candidate;
        bestSecond = at;
      }
    };
    for (const body of movers) consider(staging.bodies[body]!.from);
    for (let number: number = 0; number < staging.statements.length; ++number) {
      const entry = staging.statements[number]!;
      if (entry.from === -1 || entry.statement.type === "addition") continue;
      const entryMay = reads.statements[number]!.may;
      let shares: boolean = false;
      for (let j: number = 0; j < entryMay.length; ++j) {
        if (movers.has(entryMay[j]!.body)) {
          shares = true;
          break;
        }
      }
      if (!shares) continue;
      consider(entry.from);
      consider(entry.to);
    }
  }

  let latest: number = Infinity;
  for (let i: number = 0; i < staging.durations.length; ++i) {
    const one = staging.durations[i]!;
    if (one.to !== moment || one.most === Infinity) continue;
    const bound: number = seconds[one.from]! + one.most;
    if (bound < latest) latest = bound;
  }
  let to: number = 1;
  let bestTo: number = seconds[1]!;
  for (let one: number = 0; one < seconds.length; ++one) {
    if (free.has(one)) continue;
    const at: number = seconds[one]!;
    if (at >= latest && at < bestTo) {
      to = one;
      bestTo = at;
    }
  }
  return { statement, open: { moment, from, to } };
}
