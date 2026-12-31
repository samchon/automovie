import type { ITimed } from "../leg-solving/ITimed";
import { prepareMomentKey } from "./prepareMomentKey";

/**
 * Name a second by the moments of its staging, so that answers about it are found again when
 * another tempo has moved it.
 *
 * It has the name of the first moment that comes then. Between two moments it is named by both and
 * by its share of the time between them, to six digits. Two seconds with one name share a record
 * and no answer, because an answer is used again only for an equal question.
 */
export function nameSecond(
  { staging, schedule: { seconds }, replay, names }: Pick<ITimed, "staging" | "schedule" | "replay" | "names">,
  second: number,
): string {
  const { moments, durations } = staging;
  const owner = replay ?? names;
  const clock = owner?.clock;
  if (
    clock?.moments === moments &&
    clock.durations === durations &&
    clock.seconds === seconds
  )
    return clock.name(second);
  const keyOf = prepareMomentKey(staging);
  if (!owner) return scan(second);
  // A single question without replay pays only for its prefix of the clock.
  const first = replay ? undefined : scan(second);
  let indexed: ((second: number) => string) | undefined;
  owner.clock = { moments, durations, seconds, name };
  return first ?? name(second);

  function name(at: number): string {
    if (first !== undefined) {
      if (at === second) return first;
      if (at === Infinity || at === -Infinity) return scan(at);
    }
    indexed ??= prepare();
    return indexed(at);
  }

  function scan(second: number): string {
    let before = -1;
    let after = -1;
    for (let index = 0; index < moments.length; ++index) {
      const at = seconds[index]!;
      if (at === second) return keyOf(index);
      if (at < second && (before < 0 || at > seconds[before]!)) before = index;
      if (at > second && at < Infinity && (after < 0 ||
        at < seconds[after]!))
        after = index;
    }
    return between(second, before, after);
  }

  function prepare(): (at: number) => string {
    // Build parallel sorted arrays of unique finite seconds and their first declaration index.
    // Fast single-pass path when `seconds` is already non-decreasing avoids Map/filter/sort.
    let monotonic: boolean = true;
    let uniqueFinite: number = 0;
    let prevFinite: number = -Infinity;
    for (let i: number = 0; i < moments.length; ++i) {
      const at: number = seconds[i]!;
      if (at === Infinity) continue;
      if (at < prevFinite) {
        monotonic = false;
        break;
      }
      if (at > prevFinite) {
        ++uniqueFinite;
        prevFinite = at;
      }
    }
    let orderedSeconds: Float64Array;
    let orderedIndices: Int32Array;
    if (monotonic) {
      orderedSeconds = new Float64Array(uniqueFinite);
      orderedIndices = new Int32Array(uniqueFinite);
      let cursor: number = 0;
      let last: number = -Infinity;
      for (let i: number = 0; i < moments.length; ++i) {
        const at: number = seconds[i]!;
        if (at === Infinity || at === last) continue;
        orderedSeconds[cursor] = at;
        orderedIndices[cursor] = i;
        ++cursor;
        last = at;
      }
    } else {
      const first = new Map<number, number>();
      for (let i: number = 0; i < moments.length; ++i) {
        const at: number = seconds[i]!;
        if (at < Infinity && !first.has(at)) first.set(at, i);
      }
      const entries: [number, number][] = [...first.entries()].sort(
        (a, b) => a[0] - b[0],
      );
      orderedSeconds = new Float64Array(entries.length);
      orderedIndices = new Int32Array(entries.length);
      for (let i: number = 0; i < entries.length; ++i) {
        orderedSeconds[i] = entries[i]![0];
        orderedIndices[i] = entries[i]![1];
      }
    }
    const orderedCount: number = orderedSeconds.length;
    return lookup;

    function lookup(second: number): string {
      let low: number = 0;
      let high: number = orderedCount;
      while (low < high) {
        const mid: number = (low + high) >>> 1;
        if (orderedSeconds[mid]! < second) low = mid + 1;
        else high = mid;
      }
      if (low < orderedCount && orderedSeconds[low] === second)
        return keyOf(orderedIndices[low]!);
      const before: number = low > 0 ? orderedIndices[low - 1]! : -1;
      const after: number = low < orderedCount ? orderedIndices[low]! : -1;
      return between(second, before, after);
    }
  }

  function between(second: number, before: number, after: number): string {
    if (before === -1 || after === -1)
      return JSON.stringify([before === -1 ? null : keyOf(before), after === -1 ? null : keyOf(after)]);
    const share: number =
      (second - seconds[before]!) / (seconds[after]! - seconds[before]!);
    return JSON.stringify([
      keyOf(before),
      keyOf(after),
      Number(share.toPrecision(6)),
    ]);
  }
}
