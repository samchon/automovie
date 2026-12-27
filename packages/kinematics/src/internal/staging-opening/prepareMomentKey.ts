import type { IAutoMovieResolvedStaging } from "@automovie/interface";

import { addressKey } from "../staging-reading/addressKey";

/**
 * Prepare to name the moments of a staging so that another reading of it has the same names for them.
 *
 * A moment is named by its owner and its side. One at an offset has both from the moment that it
 * is counted from, and one at a share belongs to whoever asked for it first. So these are named
 * by the moments that they hang on, which always have smaller numbers. Only what is asked for is written.
 */
export function prepareMomentKey(
  { moments, durations }: Pick<IAutoMovieResolvedStaging, "moments" | "durations">,
): (moment: number) => string {
  const sides: (string | undefined)[] = [];
  const keys: (string | undefined)[] = [];
  const offsets: Map<number, IOffset[]> = new Map();
  for (const { from, to, least, most, statement } of durations)
    if (
      from < to &&
      least === most &&
      statement !== null &&
      moments[to]!.between === null &&
      moments[to]!.statement !== null
    ) {
      const known: IOffset[] = offsets.get(to) ?? [];
      known.push({ from, seconds: least });
      offsets.set(to, known);
    }
  return keyOf;

  function keyOf(moment: number): string {
    const known: string | undefined = keys[moment];
    if (known !== undefined) return known;
    const key: string = write(moment);
    keys[moment] = key;
    return key;
  }

  function write(moment: number): string {
    if (moments[moment]!.between === null && offsetOf(moment) === undefined)
      return sideOf(moment);
    // Number only the ancestors of this moment, in child order. Repeated
    // subexpressions have one row even when the staging numbered them twice.
    const rows = new Map<string, number>();
    const local = new Map<number, number>();
    const stack = [moment];
    while (stack.length) {
      const at = stack.at(-1)!;
      const { between } = moments[at]!;
      const offset = between ? undefined : offsetOf(at);
      const from = between?.from ?? offset?.from;
      if (from !== undefined && !local.has(from)) {
        stack.push(from);
        continue;
      }
      if (between && !local.has(between.to)) {
        stack.push(between.to);
        continue;
      }
      const row = between
        ? JSON.stringify([
            "between",
            local.get(between.from),
            local.get(between.to),
            between.share,
          ])
        : offset
          ? JSON.stringify(["offset", local.get(offset.from), offset.seconds])
          : sideOf(at);
      const number = rows.get(row) ?? rows.size;
      rows.set(row, number);
      local.set(at, number);
      stack.pop();
    }
    return "moments:" + JSON.stringify([...rows.keys()]);
  }

  function offsetOf(moment: number): IOffset | undefined {
    const candidates = offsets.get(moment);
    if (candidates)
      for (let index = candidates.length - 1; index >= 0; --index)
        if (sideOf(candidates[index]!.from) === sideOf(moment))
          return candidates[index];
    return undefined;
  }

  function sideOf(moment: number): string {
    const known: string | undefined = sides[moment];
    if (known !== undefined) return known;
    const { statement, side } = moments[moment]!;
    const name: string = JSON.stringify([addressKey(statement), side]);
    sides[moment] = name;
    return name;
  }
}

/** How a moment hangs on an earlier one. */
interface IOffset {
  readonly from: number;
  readonly seconds: number;
}
